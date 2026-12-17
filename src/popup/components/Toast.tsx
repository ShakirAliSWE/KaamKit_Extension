import { useEffect } from 'react'

export interface ToastState {
  message: string
  tone?: 'info' | 'success' | 'error'
}

interface ToastProps {
  toast: ToastState | null
  onDone: () => void
}

export function Toast({ toast, onDone }: ToastProps) {
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(onDone, 2200)
    return () => window.clearTimeout(id)
  }, [toast, onDone])

  if (!toast) return null

  return (
    <div className={`kk-toast kk-toast--${toast.tone ?? 'info'}`} role="status">
      {toast.message}
    </div>
  )
}
