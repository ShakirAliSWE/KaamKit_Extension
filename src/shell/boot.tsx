import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { applyTheme, getThemeSetting, resolveTheme } from '../lib/preferences'
import { ThemeRoot } from './theme'
import '../styles/tokens.css'
import '../styles/ui.css'

export async function boot(node: ReactNode): Promise<void> {
  try {
    const mirrored = localStorage.getItem('kaamkit-theme')
    if (mirrored === 'light' || mirrored === 'dark') applyTheme(mirrored)
    else if (mirrored === 'system') applyTheme(resolveTheme('system'))
  } catch {
    // chrome.storage still provides the theme if local storage is blocked.
  }
  const setting = await getThemeSetting()
  applyTheme(resolveTheme(setting))
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ThemeRoot initial={setting}>{node}</ThemeRoot>
    </StrictMode>,
  )
}
