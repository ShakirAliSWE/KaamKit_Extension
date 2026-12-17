;(() => {
  const EXISTING = document.getElementById('kaamkit-area-overlay')
  if (EXISTING) {
    EXISTING.remove()
    return
  }

  const overlay = document.createElement('div')
  overlay.id = 'kaamkit-area-overlay'
  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '2147483646',
    cursor: 'crosshair',
    background: 'rgba(10, 12, 14, 0.28)',
    userSelect: 'none',
  })

  const hint = document.createElement('div')
  hint.id = 'kaamkit-area-hint'
  hint.textContent = 'Drag to select · Esc to cancel'
  Object.assign(hint.style, {
    position: 'fixed',
    top: '16px',
    left: '50%',
    transform: 'translateX(-50%)',
    background: '#1a1c1e',
    color: '#f2f0eb',
    padding: '8px 14px',
    borderRadius: '8px',
    fontFamily: 'Segoe UI, system-ui, sans-serif',
    fontSize: '13px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
    zIndex: '2147483647',
    pointerEvents: 'none',
    border: '1px solid #e8a838',
  })

  const selection = document.createElement('div')
  Object.assign(selection.style, {
    position: 'fixed',
    border: '2px solid #e8a838',
    background: 'rgba(232, 168, 56, 0.12)',
    display: 'none',
    pointerEvents: 'none',
    zIndex: '2147483647',
  })

  overlay.appendChild(selection)
  document.documentElement.appendChild(overlay)
  document.documentElement.appendChild(hint)

  let startX = 0
  let startY = 0
  let dragging = false

  const cleanup = () => {
    overlay.remove()
    hint.remove()
    window.removeEventListener('keydown', onKey)
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      cleanup()
      chrome.runtime.sendMessage({ type: 'AREA_SELECT_CANCELLED' })
    }
  }

  window.addEventListener('keydown', onKey)

  overlay.addEventListener('mousedown', (e) => {
    dragging = true
    startX = e.clientX
    startY = e.clientY
    selection.style.display = 'block'
    selection.style.left = `${startX}px`
    selection.style.top = `${startY}px`
    selection.style.width = '0px'
    selection.style.height = '0px'
  })

  overlay.addEventListener('mousemove', (e) => {
    if (!dragging) return
    const x = Math.min(startX, e.clientX)
    const y = Math.min(startY, e.clientY)
    const w = Math.abs(e.clientX - startX)
    const h = Math.abs(e.clientY - startY)
    selection.style.left = `${x}px`
    selection.style.top = `${y}px`
    selection.style.width = `${w}px`
    selection.style.height = `${h}px`
  })

  overlay.addEventListener('mouseup', async (e) => {
    if (!dragging) return
    dragging = false

    const x = Math.min(startX, e.clientX)
    const y = Math.min(startY, e.clientY)
    const w = Math.abs(e.clientX - startX)
    const h = Math.abs(e.clientY - startY)

    if (w < 4 || h < 4) {
      cleanup()
      chrome.runtime.sendMessage({ type: 'AREA_SELECT_CANCELLED' })
      return
    }

    const dpr = window.devicePixelRatio || 1
    // Remove the amber selection before Chrome snapshots the tab.
    cleanup()
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    })
    await new Promise((resolve) => setTimeout(resolve, 80))

    const onCapture = async (msg: {
      type?: string
      dataUrl?: string
      error?: string
      rect?: { x: number; y: number; w: number; h: number }
      devicePixelRatio?: number
    }) => {
      if (msg.type === 'AREA_CAPTURE_ERROR') {
        chrome.runtime.onMessage.removeListener(onCapture)
        cleanup()
        chrome.runtime.sendMessage({
          type: 'AREA_SELECT_ERROR',
          error: msg.error ?? 'Capture failed',
        })
        return
      }

      if (msg.type !== 'AREA_CAPTURE_DATA' || !msg.dataUrl) return
      chrome.runtime.onMessage.removeListener(onCapture)

      try {
        const img = new Image()
        img.src = msg.dataUrl
        await img.decode()

        const canvas = document.createElement('canvas')
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('Canvas unavailable')

        ctx.drawImage(
          img,
          Math.round(x * dpr),
          Math.round(y * dpr),
          Math.round(w * dpr),
          Math.round(h * dpr),
          0,
          0,
          canvas.width,
          canvas.height,
        )

        const cropped = canvas.toDataURL('image/png')
        cleanup()
        chrome.runtime.sendMessage({
          type: 'AREA_SELECT_RESULT',
          dataUrl: cropped,
        })
      } catch (err) {
        cleanup()
        chrome.runtime.sendMessage({
          type: 'AREA_SELECT_ERROR',
          error: err instanceof Error ? err.message : 'Crop failed',
        })
      }
    }

    chrome.runtime.onMessage.addListener(onCapture)
    chrome.runtime.sendMessage({
      type: 'AREA_CAPTURE_REQUEST',
      rect: { x, y, w, h },
      devicePixelRatio: dpr,
    })
  })
})()
