import overlayScript from '../content/screenshot-overlay?script'
import { rememberScreenshot } from '../lib/activity'
import { readTabInfo } from '../lib/tabs'
import type { BgRequest, BgResponse, CookieFormData, TabInfo } from '../lib/types'

type PendingArea = {
  resolve: (dataUrl: string) => void
  reject: (err: Error) => void
}

let pendingArea: PendingArea | null = null

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Area-select capture handshake from content script
  if (message?.type === 'AREA_CAPTURE_REQUEST' && sender.tab?.windowId != null) {
    void captureVisibleTabSafe(sender.tab.windowId)
      .then((dataUrl) => {
        if (sender.tab?.id != null) {
          void chrome.tabs.sendMessage(sender.tab.id, {
            type: 'AREA_CAPTURE_DATA',
            dataUrl,
            rect: message.rect,
            devicePixelRatio: message.devicePixelRatio,
          })
        }
      })
      .catch(() => {
        if (sender.tab?.id != null) {
          void chrome.tabs.sendMessage(sender.tab.id, {
            type: 'AREA_CAPTURE_ERROR',
            error: 'Capture failed',
          })
        }
      })
    return false
  }

  if (message?.type === 'AREA_SELECT_RESULT' && pendingArea) {
    pendingArea.resolve(message.dataUrl as string)
    pendingArea = null
    return false
  }

  if (message?.type === 'AREA_SELECT_CANCELLED' && pendingArea) {
    pendingArea.reject(new Error('Selection cancelled'))
    pendingArea = null
    return false
  }

  if (message?.type === 'AREA_SELECT_ERROR' && pendingArea) {
    pendingArea.reject(new Error(String(message.error ?? 'Area capture failed')))
    pendingArea = null
    return false
  }

  handleMessage(message as BgRequest)
    .then((data) => sendResponse({ ok: true, data } satisfies BgResponse))
    .catch((err: unknown) => {
      const error = err instanceof Error ? err.message : String(err)
      sendResponse({ ok: false, error } satisfies BgResponse)
    })
  return true
})

async function handleMessage(message: BgRequest): Promise<unknown> {
  switch (message.type) {
    case 'GET_ACTIVE_TAB':
      return getActiveTab()
    case 'CAPTURE_VISIBLE':
      return captureVisible(message.tabId)
    case 'START_AREA_SELECT':
      return startAreaSelect(message.tabId)
    case 'CAPTURE_FULL_PAGE':
      return captureFullPage(message.tabId)
    case 'GET_COOKIES':
      return getCookies(message.url)
    case 'SET_COOKIE':
      return setCookie(message.cookie)
    case 'REMOVE_COOKIE':
      return removeCookie(message.url, message.name)
    case 'DOWNLOAD_DATA_URL':
      return downloadDataUrl(message.dataUrl, message.filename)
    default:
      throw new Error('Unknown message type')
  }
}

async function resolveTab(tabId?: number): Promise<TabInfo> {
  const tab =
    tabId != null
      ? await chrome.tabs.get(tabId)
      : (await chrome.tabs.query({ active: true, currentWindow: true }))[0]
  const info = tab ? readTabInfo(tab) : null
  if (!info) throw new Error('No active tab found')
  return info
}

async function getActiveTab(): Promise<TabInfo> {
  return resolveTab()
}

async function activateTabIfNeeded(tabId?: number): Promise<number | null> {
  if (tabId == null) return null
  const [current] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (current?.id === tabId) return null
  await chrome.tabs.update(tabId, { active: true })
  await delay(120)
  return current?.id ?? null
}

async function restoreActivatedTab(previousId: number | null, targetId: number): Promise<void> {
  if (previousId == null || previousId === targetId) return
  try {
    await chrome.tabs.update(previousId, { active: true })
  } catch {
    // The previous tab can close while a capture is running.
  }
}

async function captureVisible(tabId?: number): Promise<string> {
  const tab = await resolveTab(tabId)
  const previousId = await activateTabIfNeeded(tabId)
  try {
    await clearScreenshotUi(tab.id)
    return await captureVisibleTabSafe(tab.windowId)
  } finally {
    await restoreActivatedTab(previousId, tab.id)
  }
}

async function startAreaSelect(tabId?: number): Promise<{ started: boolean }> {
  const tab = await resolveTab(tabId)
  assertInjectable(tab.url)
  if (tabId != null) await activateTabIfNeeded(tabId)

  // Popup will close when the page is clicked; finish capture in background.
  pendingArea = {
    resolve: (dataUrl: string) => {
      void rememberScreenshot('area', dataUrl).catch(() => undefined)
      void downloadDataUrl(
        dataUrl,
        `kaamkit-area-${timestamp()}.png`,
      ).catch(() => undefined)
    },
    reject: () => undefined,
  }

  const overlayPath = overlayScript.replace(/^\//, '')
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: [overlayPath],
  })

  setTimeout(() => {
    pendingArea = null
  }, 120_000)

  return { started: true }
}

function timestamp(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

async function captureFullPage(tabId?: number): Promise<string> {
  const tab = await resolveTab(tabId)
  assertInjectable(tab.url)
  const previousId = await activateTabIfNeeded(tabId)
  try {
    return await stitchFullPage(tab)
  } finally {
    await restoreActivatedTab(previousId, tab.id)
  }
}

async function stitchFullPage(tab: TabInfo): Promise<string> {
  const [{ result: metrics }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const doc = document.documentElement
      const body = document.body
      return {
        scrollWidth: Math.max(doc.scrollWidth, body?.scrollWidth ?? 0),
        scrollHeight: Math.max(doc.scrollHeight, body?.scrollHeight ?? 0),
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        devicePixelRatio: window.devicePixelRatio || 1,
      }
    },
  })

  if (!metrics) {
    throw new Error('Could not read page metrics')
  }

  const {
    scrollWidth,
    scrollHeight,
    viewportWidth,
    viewportHeight,
    devicePixelRatio,
  } = metrics

  // Cap extreme pages to avoid OOM
  const maxDimension = 16000
  const outW = Math.min(Math.floor(scrollWidth * devicePixelRatio), maxDimension)
  const outH = Math.min(Math.floor(scrollHeight * devicePixelRatio), maxDimension)
  const scaleX = outW / (scrollWidth * devicePixelRatio)
  const scaleY = outH / (scrollHeight * devicePixelRatio)

  await clearScreenshotUi(tab.id)
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const style = document.createElement('style')
      style.id = 'kaamkit-fullpage-fix'
      style.textContent = `*, *::before, *::after { scroll-behavior: auto !important; }`
      document.documentElement.appendChild(style)
      ;(
        window as unknown as { __kaamkitPrevOverflow?: string }
      ).__kaamkitPrevOverflow = document.documentElement.style.overflow
      document.documentElement.style.overflow = 'hidden'

      const bars: { el: HTMLElement; visibility: string }[] = []
      const vw = window.innerWidth
      const vh = window.innerHeight
      document.body?.querySelectorAll<HTMLElement>('*').forEach((el) => {
        const pos = getComputedStyle(el).position
        if (pos !== 'fixed' && pos !== 'sticky') return
        const rect = el.getBoundingClientRect()
        if (rect.width < 4 || rect.height < 4) return
        const touchesTop = rect.top <= 4
        const touchesBottom = rect.bottom >= vh - 4
        const touchesLeft = rect.left <= 4
        const touchesRight = rect.right >= vw - 4
        const thinHoriz = rect.height < vh * 0.4 && rect.width > vw * 0.4
        const thinVert = rect.width < vw * 0.45 && rect.height > vh * 0.3
        const isBar =
          ((touchesTop || touchesBottom) && thinHoriz) ||
          ((touchesLeft || touchesRight) && thinVert)
        if (!isBar) return
        bars.push({ el, visibility: el.style.visibility })
      })
      ;(
        window as unknown as {
          __kaamkitBars?: { el: HTMLElement; visibility: string }[]
        }
      ).__kaamkitBars = bars
    },
  })

  try {
    const xSteps = Math.max(1, Math.ceil(scrollWidth / viewportWidth))
    const ySteps = Math.max(1, Math.ceil(scrollHeight / viewportHeight))
    const slices: { x: number; y: number; dataUrl: string }[] = []

    for (let y = 0; y < ySteps; y++) {
      for (let x = 0; x < xSteps; x++) {
        const scrollX = Math.min(
          x * viewportWidth,
          Math.max(0, scrollWidth - viewportWidth),
        )
        const scrollY = Math.min(
          y * viewportHeight,
          Math.max(0, scrollHeight - viewportHeight),
        )

        const barMode: 'show' | 'hide' | 'bottom' =
          x === 0 && y === 0 ? 'show' : y === ySteps - 1 && x === 0 ? 'bottom' : 'hide'

        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: (sx: number, sy: number, mode: 'show' | 'hide' | 'bottom') => {
            window.scrollTo(sx, sy)
            const bars =
              (
                window as unknown as {
                  __kaamkitBars?: { el: HTMLElement; visibility: string }[]
                }
              ).__kaamkitBars ?? []
            for (const item of bars) {
              if (mode === 'show') {
                item.el.style.visibility = item.visibility
                continue
              }
              if (mode === 'bottom') {
                const style = getComputedStyle(item.el)
                const bottomAnchored =
                  style.bottom !== 'auto' &&
                  (style.top === 'auto' || Number.parseFloat(style.top) > window.innerHeight / 2)
                item.el.style.visibility = bottomAnchored ? item.visibility : 'hidden'
                continue
              }
              item.el.style.visibility = 'hidden'
            }
          },
          args: [scrollX, scrollY, barMode],
        })

        await delay(200)
        const dataUrl = await captureVisibleTabSafe(tab.windowId)
        slices.push({ x: scrollX, y: scrollY, dataUrl })
      }
    }

    const canvas = new OffscreenCanvas(outW, outH)
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Could not create canvas context')
    }

    for (const slice of slices) {
      const blob = await (await fetch(slice.dataUrl)).blob()
      const bitmap = await createImageBitmap(blob)
      ctx.drawImage(
        bitmap,
        Math.floor(slice.x * devicePixelRatio * scaleX),
        Math.floor(slice.y * devicePixelRatio * scaleY),
        Math.floor(bitmap.width * scaleX),
        Math.floor(bitmap.height * scaleY),
      )
      bitmap.close()
    }

    const outBlob = await canvas.convertToBlob({ type: 'image/png' })
    return await blobToDataUrl(outBlob)
  } finally {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        document.getElementById('kaamkit-fullpage-fix')?.remove()
        const win = window as unknown as {
          __kaamkitPrevOverflow?: string
          __kaamkitBars?: { el: HTMLElement; visibility: string }[]
        }
        for (const item of win.__kaamkitBars ?? []) {
          item.el.style.visibility = item.visibility
        }
        delete win.__kaamkitBars
        document.documentElement.style.overflow = win.__kaamkitPrevOverflow ?? ''
        window.scrollTo(0, 0)
      },
    })
  }
}

async function getCookies(url: string): Promise<chrome.cookies.Cookie[]> {
  return chrome.cookies.getAll({ url })
}

async function setCookie(
  cookie: CookieFormData,
): Promise<chrome.cookies.Cookie> {
  const details: chrome.cookies.SetDetails = {
    url: cookie.url,
    name: cookie.name,
    value: cookie.value,
    path: cookie.path || '/',
    secure: cookie.secure,
    httpOnly: cookie.httpOnly,
  }

  if (cookie.domain) {
    details.domain = cookie.domain
  }

  if (cookie.sameSite !== 'unspecified') {
    details.sameSite = cookie.sameSite
  }

  if (cookie.expirationDate) {
    details.expirationDate = cookie.expirationDate
  }

  const result = await chrome.cookies.set(details)
  if (!result) {
    throw new Error('Failed to set cookie')
  }
  return result
}

async function removeCookie(url: string, name: string): Promise<boolean> {
  const result = await chrome.cookies.remove({ url, name })
  return Boolean(result)
}

async function downloadDataUrl(
  dataUrl: string,
  filename: string,
): Promise<void> {
  await chrome.downloads.download({
    url: dataUrl,
    filename,
    saveAs: true,
  })
}

function assertInjectable(url: string): void {
  if (
    url.startsWith('chrome://') ||
    url.startsWith('chrome-extension://') ||
    url.startsWith('edge://') ||
    url.startsWith('about:') ||
    url.startsWith('devtools://') ||
    url.startsWith('https://chrome.google.com/webstore') ||
    url.startsWith('https://chromewebstore.google.com')
  ) {
    throw new Error('Cannot run on this page. Open a normal website tab.')
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function clearScreenshotUi(tabId: number): Promise<void> {
  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        const overlay = document.getElementById('kaamkit-area-overlay')
        const hint = document.getElementById('kaamkit-area-hint')
        const had = Boolean(overlay || hint)
        overlay?.remove()
        hint?.remove()
        return had
      },
    })
    if (result) await delay(80)
  } catch {
    // Restricted pages cannot run scripts; capture will fail on its own.
  }
}

// Chrome allows 2 captureVisibleTab calls per second, then rejects with
// MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND. Space every capture and retry once.
const CAPTURE_GAP_MS = 600
const QUOTA_RETRY_MS = 1100

let lastCaptureAt = 0
let captureQueue: Promise<void> = Promise.resolve()

function isCaptureQuotaError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err)
  return message.includes('MAX_CAPTURE_VISIBLE_TAB')
}

function captureVisibleTabSafe(windowId?: number): Promise<string> {
  const task = captureQueue.then(async () => {
    const elapsed = Date.now() - lastCaptureAt
    if (lastCaptureAt > 0 && elapsed < CAPTURE_GAP_MS) {
      await delay(CAPTURE_GAP_MS - elapsed)
    }

    const shoot = () =>
      windowId == null
        ? chrome.tabs.captureVisibleTab({ format: 'png' })
        : chrome.tabs.captureVisibleTab(windowId, { format: 'png' })

    try {
      const dataUrl = await shoot()
      lastCaptureAt = Date.now()
      return dataUrl
    } catch (err) {
      if (!isCaptureQuotaError(err)) throw err
      await delay(QUOTA_RETRY_MS)
      try {
        const dataUrl = await shoot()
        lastCaptureAt = Date.now()
        return dataUrl
      } catch (retryErr) {
        if (isCaptureQuotaError(retryErr)) {
          throw new Error('Chrome is limiting screenshots. Wait a second and try again.')
        }
        throw retryErr
      }
    }
  })

  captureQueue = task.then(
    () => undefined,
    () => undefined,
  )
  return task
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return `data:image/png;base64,${btoa(binary)}`
}
