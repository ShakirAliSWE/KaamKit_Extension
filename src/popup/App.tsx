import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Moon, PanelTopOpen, Settings, Sun } from 'lucide-react'
import { rememberScreenshot } from '../lib/activity'
import { parseCssColor, pushRecentColor } from '../lib/colors'
import { eyeDropperSupported, openEyeDropper } from '../lib/eyedropper'
import { sendMessage } from '../lib/messaging'
import { getFavorites, getRecentTools, toggleFavorite, touchRecent } from '../lib/preferences'
import { isWebTab, saveWorkspaceTab } from '../lib/tabs'
import { getModule, SEARCHABLE_MODULES, type ModuleId } from '../lib/tools'
import type { TabInfo } from '../lib/types'
import { CommandPalette, useCommandShortcut } from '../shell/CommandPalette'
import { EmptyState } from '../shell/EmptyState'
import { SettingsPanel } from '../shell/SettingsPanel'
import { useTheme } from '../shell/theme'
import { ToolBrowser } from '../shell/ToolBrowser'
import { ToolGlyph } from '../shell/ToolGlyph'
import { ColorPanel } from './components/ColorPanel'
import { CookiesPanel } from './components/CookiesPanel'
import { JsonPanel } from './components/JsonPanel'
import { ScreenshotPanel } from './components/ScreenshotPanel'
import { Toast, type ToastState } from './components/Toast'

type PopupView = 'home' | Exclude<ModuleId, 'dashboard'>

export default function App() {
  const { resolved, setSetting } = useTheme()
  const [view, setView] = useState<PopupView>('home')
  const [query, setQuery] = useState('')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [tab, setTab] = useState<TabInfo | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [pickedHex, setPickedHex] = useState<string | null>(null)
  const [recents, setRecents] = useState<ModuleId[]>([])
  const [favorites, setFavorites] = useState<ModuleId[]>([])

  const onToast = useCallback((next: ToastState) => setToast(next), [])
  const togglePalette = useCallback(() => setPaletteOpen((open) => !open), [])
  useCommandShortcut(togglePalette)

  useEffect(() => {
    void sendMessage<TabInfo>({ type: 'GET_ACTIVE_TAB' })
      .then(setTab)
      .catch(() => setTab(null))
    void Promise.all([getRecentTools(), getFavorites()]).then(([recentTools, favoriteTools]) => {
      setRecents(recentTools)
      setFavorites(favoriteTools)
    })
  }, [])

  const openModule = useCallback(async (id: ModuleId) => {
    if (id === 'dashboard') {
      setView('home')
      setQuery('')
      return
    }
    const next = await touchRecent(id)
    setRecents(next)
    setView(id)
    setQuery('')
  }, [])

  const captureView = async () => {
    try {
      const dataUrl = await sendMessage<string>({ type: 'CAPTURE_VISIBLE' })
      await rememberScreenshot('visible', dataUrl)
      onToast({ message: 'Viewport captured', tone: 'success' })
      await openModule('screenshot')
    } catch (err) {
      onToast({
        message: err instanceof Error ? err.message : 'Capture failed',
        tone: 'error',
      })
    }
  }

  const pickColor = async () => {
    if (!eyeDropperSupported()) {
      onToast({ message: 'EyeDropper is not available in this browser', tone: 'error' })
      return
    }
    try {
      const hex = await openEyeDropper()
      const parsed = parseCssColor(hex)
      if (!parsed) throw new Error('Could not parse color')
      await pushRecentColor(parsed.hex)
      setPickedHex(parsed.hex)
      onToast({ message: 'Color picked', tone: 'success' })
      await openModule('color')
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        onToast({ message: 'Pick cancelled', tone: 'info' })
        return
      }
      onToast({
        message: err instanceof Error ? err.message : 'Pick failed',
        tone: 'error',
      })
    }
  }

  const openWorkspace = async () => {
    if (tab && isWebTab(tab)) await saveWorkspaceTab(tab)
    await chrome.runtime.openOptionsPage()
  }

  const module = view === 'home' ? null : getModule(view)

  return (
    <div className="kk-popup">
      <div className="kk-popup__scroll">
        {view === 'home' ? (
          <>
            <header className="kk-header">
              <div className="kk-brand">
                <span className="kk-brand__mark" aria-hidden="true" />
                <div className="kk-brand__copy">
                  <h1 className="kk-brand__name">KaamKit</h1>
                  <p className="kk-brand__tag">Your Everyday Developer Toolkit</p>
                </div>
              </div>
              <div className="kk-header__actions">
                {tab?.hostname && (
                  <span className="kk-host" title={tab.url}>
                    {tab.hostname}
                  </span>
                )}
                <button
                  type="button"
                  className="kk-icon-btn"
                  aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  onClick={() => setSetting(resolved === 'dark' ? 'light' : 'dark')}
                >
                  {resolved === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                </button>
                <button
                  type="button"
                  className="kk-icon-btn"
                  aria-label="Settings"
                  onClick={() => void openModule('settings')}
                >
                  <Settings size={15} />
                </button>
              </div>
            </header>
            <div className="kk-pad">
              <ToolBrowser
                query={query}
                onQuery={setQuery}
                searchable={SEARCHABLE_MODULES}
                recents={recents}
                favorites={favorites}
                onOpen={(id) => void openModule(id)}
                onToggleFavorite={(id) => void toggleFavorite(id).then(setFavorites)}
                onCapture={() => void captureView()}
                onPick={() => void pickColor()}
                onCopyColor={(hex) => onToast({ message: `${hex} copied`, tone: 'success' })}
              />
              <div className="kk-footer">
                <button type="button" className="kk-btn kk-btn--block" onClick={() => void openWorkspace()}>
                  <PanelTopOpen size={15} strokeWidth={1.75} />
                  Open workspace
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="kk-frame__bar">
              <button type="button" className="kk-icon-btn" aria-label="Back" onClick={() => setView('home')}>
                <ArrowLeft size={16} />
              </button>
              <h1 className="kk-frame__title">{module?.name}</h1>
            </div>
            <div className="kk-frame__body">
              {view === 'screenshot' && <ScreenshotPanel onToast={onToast} />}
              {view === 'color' && <ColorPanel onToast={onToast} initialHex={pickedHex} />}
              {view === 'cookies' && <CookiesPanel tab={tab} onToast={onToast} />}
              {view === 'json' && <JsonPanel onToast={onToast} />}
              {view === 'settings' && <SettingsPanel />}
              {module && !module.available && (
                <EmptyState
                  icon={<ToolGlyph id={module.id} size={18} />}
                  title={module.name}
                  body="This module is not built yet. Screenshot, Color, Cookies, and JSON still work."
                />
              )}
            </div>
          </>
        )}
      </div>
      <Toast toast={toast} onDone={() => setToast(null)} />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onOpen={(id) => void openModule(id)}
        onCapture={() => void captureView()}
        onPick={() => void pickColor()}
      />
    </div>
  )
}
