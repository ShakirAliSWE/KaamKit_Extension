import { useEffect, useState } from 'react'
import { Camera, Copy, Crop, Download, ScanLine } from 'lucide-react'
import { rememberScreenshot } from '../../lib/activity'
import { copyDataUrl, sendMessage } from '../../lib/messaging'
import { captureNeedsTab, selectedTabId, useTargetSelection } from '../../shell/target-tab'
import type { ToastState } from './Toast'

interface ScreenshotPanelProps {
  onToast: (toast: ToastState) => void
}

export function ScreenshotPanel({ onToast }: ScreenshotPanelProps) {
  const target = useTargetSelection()
  const tabId = selectedTabId(target)
  const blocked = captureNeedsTab(target)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    const applyStored = (value: unknown) => {
      if (typeof value === 'string') setPreview(value)
    }
    void chrome.storage.local.get(['kaamkit_last_screenshot']).then((data) => {
      applyStored(data.kaamkit_last_screenshot)
    })
    const onChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && changes.kaamkit_last_screenshot) {
        applyStored(changes.kaamkit_last_screenshot.newValue)
      }
    }
    chrome.storage.onChanged.addListener(onChange)
    return () => chrome.storage.onChanged.removeListener(onChange)
  }, [])

  const stamp = () => {
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  }

  const captureVisible = async () => {
    setBusy('visible')
    try {
      const dataUrl = await sendMessage<string>({ type: 'CAPTURE_VISIBLE', tabId })
      setPreview(dataUrl)
      await rememberScreenshot('visible', dataUrl)
      onToast({ message: 'Viewport captured', tone: 'success' })
    } catch (err) {
      onToast({
        message: err instanceof Error ? err.message : 'Capture failed',
        tone: 'error',
      })
    } finally {
      setBusy(null)
    }
  }

  const captureArea = async () => {
    setBusy('area')
    try {
      await sendMessage({ type: 'START_AREA_SELECT', tabId })
      onToast({
        message: 'Drag on the page to select an area',
        tone: 'info',
      })
      if (target.scope === 'active') window.close()
    } catch (err) {
      onToast({
        message: err instanceof Error ? err.message : 'Could not start selection',
        tone: 'error',
      })
      setBusy(null)
    }
  }

  const captureFull = async () => {
    setBusy('full')
    try {
      const dataUrl = await sendMessage<string>({ type: 'CAPTURE_FULL_PAGE', tabId })
      setPreview(dataUrl)
      await rememberScreenshot('full', dataUrl)
      onToast({ message: 'Full page captured', tone: 'success' })
    } catch (err) {
      onToast({
        message: err instanceof Error ? err.message : 'Full page failed',
        tone: 'error',
      })
    } finally {
      setBusy(null)
    }
  }

  const download = async () => {
    if (!preview) return
    try {
      await sendMessage({
        type: 'DOWNLOAD_DATA_URL',
        dataUrl: preview,
        filename: `kaamkit-${stamp()}.png`,
      })
      onToast({ message: 'Download started', tone: 'success' })
    } catch (err) {
      onToast({
        message: err instanceof Error ? err.message : 'Download failed',
        tone: 'error',
      })
    }
  }

  const copy = async () => {
    if (!preview) return
    try {
      await copyDataUrl(preview)
      onToast({ message: 'Copied to clipboard', tone: 'success' })
    } catch (err) {
      onToast({
        message: err instanceof Error ? err.message : 'Copy failed',
        tone: 'error',
      })
    }
  }

  return (
    <div className="kk-panel">
      <p className="kk-panel__lead">Capture the page — viewport, selection, or full scroll.</p>

      {blocked && <p className="kk-note">Choose a website tab in the header before capturing.</p>}

      <div className="kk-btn-stack">
        <button
          type="button"
          className="kk-btn kk-btn--primary"
          disabled={Boolean(busy) || blocked}
          onClick={() => void captureVisible()}
        >
          <Camera size={15} strokeWidth={1.75} />
          {busy === 'visible' ? 'Capturing…' : 'Visible area'}
        </button>
        <button
          type="button"
          className="kk-btn"
          disabled={Boolean(busy) || blocked}
          onClick={() => void captureArea()}
        >
          <Crop size={15} strokeWidth={1.75} />
          {busy === 'area' ? 'Starting…' : 'Selected area'}
        </button>
        <button
          type="button"
          className="kk-btn"
          disabled={Boolean(busy) || blocked}
          onClick={() => void captureFull()}
        >
          <ScanLine size={15} strokeWidth={1.75} />
          {busy === 'full' ? 'Stitching page…' : 'Full page'}
        </button>
      </div>

      {!preview && !busy && <p className="kk-note">No capture yet. Choose a capture mode above.</p>}

      {preview && (
        <div className="kk-preview">
          <img src={preview} alt="Screenshot preview" />
          <div className="kk-row">
            <button type="button" className="kk-btn kk-btn--primary" onClick={() => void download()}>
              <Download size={15} strokeWidth={1.75} />
              Download
            </button>
            <button type="button" className="kk-btn" onClick={() => void copy()}>
              <Copy size={15} strokeWidth={1.75} />
              Copy
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
