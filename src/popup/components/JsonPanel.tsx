import { useState } from 'react'
import { Braces, Check, Copy, Eraser, Minimize2 } from 'lucide-react'
import { formatJson, validateJson } from '../../lib/json'
import { copyText } from '../../lib/messaging'
import type { ToastState } from './Toast'

interface JsonPanelProps {
  onToast: (toast: ToastState) => void
}

export function JsonPanel({ onToast }: JsonPanelProps) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  const run = (mode: 'format' | 'minify' | 'validate') => {
    if (mode === 'validate') {
      const result = validateJson(text)
      setError(result.error ?? null)
      onToast({
        message: result.ok ? 'Valid JSON' : result.error ?? 'Invalid',
        tone: result.ok ? 'success' : 'error',
      })
      return
    }

    const result = formatJson(text, mode === 'minify')
    setError(result.error ?? null)
    if (result.ok) {
      setText(result.text)
      onToast({
        message: mode === 'minify' ? 'Minified' : 'Formatted',
        tone: 'success',
      })
    } else {
      onToast({ message: result.error ?? 'Invalid JSON', tone: 'error' })
    }
  }

  const copy = async () => {
    if (!text.trim()) {
      onToast({ message: 'Nothing to copy', tone: 'info' })
      return
    }
    try {
      await copyText(text)
      onToast({ message: 'Copied', tone: 'success' })
    } catch {
      onToast({ message: 'Copy failed', tone: 'error' })
    }
  }

  return (
    <div className="kk-panel kk-panel--fill">
      <p className="kk-panel__lead">Paste JSON to format, minify, or validate.</p>

      <textarea
        className="kk-textarea"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setError(null)
        }}
        placeholder='{"hello": "kaamkit"}'
        spellCheck={false}
      />

      {error && <div className="kk-error">{error}</div>}

      <div className="kk-row kk-row--wrap">
        <button type="button" className="kk-btn kk-btn--primary" onClick={() => run('format')}>
          <Braces size={15} strokeWidth={1.75} />
          Format
        </button>
        <button type="button" className="kk-btn" onClick={() => run('minify')}>
          <Minimize2 size={15} strokeWidth={1.75} />
          Minify
        </button>
        <button type="button" className="kk-btn" onClick={() => run('validate')}>
          <Check size={15} strokeWidth={1.75} />
          Validate
        </button>
        <button type="button" className="kk-btn" onClick={() => void copy()}>
          <Copy size={15} strokeWidth={1.75} />
          Copy
        </button>
        <button
          type="button"
          className="kk-btn kk-btn--ghost"
          onClick={() => {
            setText('')
            setError(null)
          }}
        >
          <Eraser size={15} strokeWidth={1.75} />
          Clear
        </button>
      </div>
    </div>
  )
}
