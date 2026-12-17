export type ShotKind = 'visible' | 'area' | 'full'

export interface StoredShot {
  id: string
  createdAt: number
  kind: ShotKind
  dataUrl: string
}

export interface ClipboardItem {
  id: string
  createdAt: number
  text: string
}

const SHOTS_KEY = 'kaamkit_recent_screenshots'
const CLIP_KEY = 'kaamkit_clipboard_items'
const MAX_SHOTS = 4

function isShot(value: unknown): value is StoredShot {
  if (!value || typeof value !== 'object') return false
  const shot = value as StoredShot
  return (
    typeof shot.id === 'string' &&
    typeof shot.createdAt === 'number' &&
    typeof shot.dataUrl === 'string' &&
    (shot.kind === 'visible' || shot.kind === 'area' || shot.kind === 'full')
  )
}

function isClip(value: unknown): value is ClipboardItem {
  if (!value || typeof value !== 'object') return false
  const item = value as ClipboardItem
  return typeof item.id === 'string' && typeof item.createdAt === 'number' && typeof item.text === 'string' && item.text.length > 0
}

export async function getRecentScreenshots(): Promise<StoredShot[]> {
  const data = await chrome.storage.local.get(SHOTS_KEY)
  const list = data[SHOTS_KEY]
  if (!Array.isArray(list)) return []
  return list.filter(isShot).slice(0, MAX_SHOTS)
}

export async function rememberScreenshot(kind: ShotKind, dataUrl: string): Promise<void> {
  const current = await getRecentScreenshots()
  const next: StoredShot[] = [
    { id: `${Date.now()}`, createdAt: Date.now(), kind, dataUrl },
    ...current,
  ].slice(0, MAX_SHOTS)
  const payload = {
    [SHOTS_KEY]: next,
    kaamkit_last_screenshot: dataUrl,
    kaamkit_last_screenshot_at: Date.now(),
  }
  try {
    await chrome.storage.local.set(payload)
  } catch {
    await chrome.storage.local.set({
      [SHOTS_KEY]: next.slice(0, 1),
      kaamkit_last_screenshot: dataUrl,
      kaamkit_last_screenshot_at: Date.now(),
    })
  }
}

export async function getClipboardItems(): Promise<ClipboardItem[]> {
  const data = await chrome.storage.local.get(CLIP_KEY)
  const list = data[CLIP_KEY]
  if (!Array.isArray(list)) return []
  return list.filter(isClip).slice(0, 8)
}

export function commandShortcutLabel(): string {
  const platform = navigator.platform || ''
  const mac = /Mac|iPhone|iPad/i.test(platform) || /Mac/i.test(navigator.userAgent)
  return mac ? '⌘K' : 'Ctrl K'
}
