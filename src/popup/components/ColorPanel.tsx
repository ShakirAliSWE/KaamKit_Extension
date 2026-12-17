import { useEffect, useState } from 'react'
import { Pipette } from 'lucide-react'
import {
  fromRgb,
  parseCssColor,
  pushRecentColor,
  readRecentColors,
  type ColorFormats,
} from '../../lib/colors'
import { eyeDropperSupported, openEyeDropper } from '../../lib/eyedropper'
import { copyText } from '../../lib/messaging'
import type { ToastState } from './Toast'

interface ColorPanelProps {
  onToast: (toast: ToastState) => void
  initialHex?: string | null
}

export function ColorPanel({ onToast, initialHex = null }: ColorPanelProps) {
  const [color, setColor] = useState<ColorFormats | null>(null)
  const [recents, setRecents] = useState<string[]>([])
  const [picking, setPicking] = useState(false)

  useEffect(() => {
    void readRecentColors().then(setRecents)
  }, [])

  useEffect(() => {
    if (!initialHex) return
    const parsed = parseCssColor(initialHex)
    if (parsed) setColor(parsed)
  }, [initialHex])

  const remember = async (hex: string) => {
    setRecents(await pushRecentColor(hex))
  }

  const apply = async (formats: ColorFormats) => {
    setColor(formats)
    await remember(formats.hex)
  }

  const pick = async () => {
    if (!eyeDropperSupported()) {
      onToast({ message: 'EyeDropper not supported in this browser', tone: 'error' })
      return
    }
    setPicking(true)
    try {
      const parsed = parseCssColor(await openEyeDropper())
      if (!parsed) throw new Error('Could not parse color')
      await apply(parsed)
      onToast({ message: 'Color picked', tone: 'success' })
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        onToast({ message: 'Pick cancelled', tone: 'info' })
      } else {
        onToast({
          message: err instanceof Error ? err.message : 'Pick failed',
          tone: 'error',
        })
      }
    } finally {
      setPicking(false)
    }
  }

  const copy = async (value: string, label: string) => {
    try {
      await copyText(value)
      onToast({ message: `${label} copied`, tone: 'success' })
    } catch {
      onToast({ message: 'Copy failed', tone: 'error' })
    }
  }

  return (
    <div className="kk-panel">
      <p className="kk-panel__lead">Pick any pixel from the page and copy HEX, RGB, or HSL.</p>

      <button
        type="button"
        className="kk-btn kk-btn--primary kk-btn--block"
        disabled={picking}
        onClick={() => void pick()}
      >
        <Pipette size={15} strokeWidth={1.75} />
        {picking ? 'Picking…' : 'Pick from page'}
      </button>

      {!color && recents.length === 0 && (
        <p className="kk-note">No color picked yet.</p>
      )}

      {color && (
        <div className="kk-color-card">
          <div
            className="kk-color-swatch"
            style={{ background: color.hex }}
            title={color.hex}
          />
          <div className="kk-color-values">
            <button type="button" className="kk-chip" onClick={() => void copy(color.hex, 'HEX')}>
              <span>HEX</span>
              <strong>{color.hex}</strong>
            </button>
            <button type="button" className="kk-chip" onClick={() => void copy(color.rgb, 'RGB')}>
              <span>RGB</span>
              <strong>{color.rgb}</strong>
            </button>
            <button type="button" className="kk-chip" onClick={() => void copy(color.hsl, 'HSL')}>
              <span>HSL</span>
              <strong>{color.hsl}</strong>
            </button>
          </div>
        </div>
      )}

      {recents.length > 0 && (
        <div className="kk-recents">
          <div className="kk-section-label">Recent</div>
          <div className="kk-swatch-row">
            {recents.map((hex) => (
              <button
                key={hex}
                type="button"
                className="kk-mini-swatch"
                style={{ background: hex }}
                title={hex}
                onClick={() => {
                  const parsed = parseCssColor(hex) ?? fromRgb(0, 0, 0)
                  void apply(parsed)
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
