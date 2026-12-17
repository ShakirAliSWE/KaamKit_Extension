import { useCallback, useEffect, useState } from 'react'
import clsx from 'clsx'
import { Moon, Sun } from 'lucide-react'
import { commandShortcutLabel, rememberScreenshot } from '../lib/activity'
import { parseCssColor, pushRecentColor } from '../lib/colors'
import { eyeDropperSupported, openEyeDropper } from '../lib/eyedropper'
import { sendMessage } from '../lib/messaging'
import { getFavorites, getRecentTools, toggleFavorite, touchRecent } from '../lib/preferences'
import { isWebTab, listWebTabs, loadWorkspaceTab, saveWorkspaceTab } from '../lib/tabs'
import { getModule, WORKSPACE_NAV, type ModuleId } from '../lib/tools'
import type { TabInfo } from '../lib/types'
import { CommandPalette, useCommandShortcut } from '../shell/CommandPalette'
import { Dashboard } from '../shell/Dashboard'
import { EmptyState } from '../shell/EmptyState'
import { PageHeader } from '../shell/PageHeader'
import { SettingsPanel } from '../shell/SettingsPanel'
import { captureNeedsTab, selectedTabId, TargetTabProvider } from '../shell/target-tab'
import { useTheme } from '../shell/theme'
import { ToolGlyph } from '../shell/ToolGlyph'
import { ColorPanel } from '../popup/components/ColorPanel'
import { CookiesPanel } from '../popup/components/CookiesPanel'
import { JsonPanel } from '../popup/components/JsonPanel'
import { ScreenshotPanel } from '../popup/components/ScreenshotPanel'
import { Toast, type ToastState } from '../popup/components/Toast'

export function WorkspaceApp() {
  const { resolved, setSetting } = useTheme()
  const [page, setPage] = useState<ModuleId>('dashboard')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [pickedHex, setPickedHex] = useState<string | null>(null)
  const [recents, setRecents] = useState<ModuleId[]>([])
  const [favorites, setFavorites] = useState<ModuleId[]>([])
  const [target, setTarget] = useState<TabInfo | null>(null)
  const [webTabs, setWebTabs] = useState<TabInfo[]>([])
  const [tabsReady, setTabsReady] = useState(false)

  const onToast = useCallback((next: ToastState) => setToast(next), [])
  const togglePalette = useCallback(() => setPaletteOpen((open) => !open), [])
  useCommandShortcut(togglePalette)
  const selection = { scope: 'fixed' as const, tab: target }
  const blocked = captureNeedsTab(selection)
  const tabId = selectedTabId(selection)

  const refreshTabs = useCallback(async () => {
    const [pages, saved] = await Promise.all([listWebTabs(), loadWorkspaceTab()])
    setWebTabs(pages)
    setTarget(saved)
    setTabsReady(true)
  }, [])

  useEffect(() => {
    void refreshTabs()
    void Promise.all([getRecentTools(), getFavorites()]).then(([recentTools, favoriteTools]) => {
      setRecents(recentTools)
      setFavorites(favoriteTools)
    })
    const onFocus = () => void refreshTabs()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refreshTabs])

  const openModule = useCallback(async (id: ModuleId) => {
    if (id !== 'dashboard' && id !== 'settings') {
      setRecents(await touchRecent(id))
    }
    setPage(id)
    setPaletteOpen(false)
  }, [])

  const captureView = async () => {
    if (blocked || tabId == null) {
      onToast({ message: 'Choose a website tab first', tone: 'info' })
      return
    }
    try {
      const dataUrl = await sendMessage<string>({ type: 'CAPTURE_VISIBLE', tabId })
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

  const chooseTab = async (id: number) => {
    const next = webTabs.find((item) => item.id === id)
    if (!next || !isWebTab(next)) return
    await saveWorkspaceTab(next)
    setTarget(next)
  }

  const current = getModule(page)
  const tabOptions =
    target && !webTabs.some((item) => item.id === target.id) ? [target, ...webTabs] : webTabs

  return (
    <TargetTabProvider value={selection}>
      <div className="kk-shell">
        <aside className="kk-sidebar">
          <div className="kk-brand">
            <span className="kk-brand__mark" aria-hidden="true" />
            <div className="kk-brand__copy">
              <h1 className="kk-brand__name">KaamKit</h1>
              <p className="kk-brand__tag">Your Everyday Developer Toolkit</p>
            </div>
          </div>
          <nav className="kk-sidebar__nav" aria-label="Workspace">
            {WORKSPACE_NAV.map((mod) => (
              <button
                key={mod.id}
                type="button"
                className={clsx('kk-nav-btn', page === mod.id && 'is-active')}
                aria-current={page === mod.id ? 'page' : undefined}
                onClick={() => void openModule(mod.id)}
              >
                <span className="kk-nav-btn__icon">
                  <ToolGlyph id={mod.id} size={15} />
                </span>
                <span className="kk-nav-btn__copy">
                  <span className="kk-nav-btn__name">{mod.name}</span>
                </span>
              </button>
            ))}
          </nav>
        </aside>

        <div className="kk-shell__main">
          <header className="kk-topbar">
            <div className="kk-topbar__search">
              <button type="button" className="kk-command" onClick={() => setPaletteOpen(true)}>
                <span>Search tools and actions</span>
                <kbd>{commandShortcutLabel()}</kbd>
              </button>
            </div>
            <label className="kk-field kk-topbar__tab">
              <span className="kk-field__label">Website tab</span>
              <select
                className="kk-select"
                value={target?.id ?? ''}
                onFocus={() => void refreshTabs()}
                onChange={(event) => void chooseTab(Number(event.target.value))}
              >
                <option value="">{tabsReady ? 'Choose a tab' : 'Loading tabs…'}</option>
                {tabOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.hostname} — {item.title || item.url}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="kk-icon-btn"
              aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => setSetting(resolved === 'dark' ? 'light' : 'dark')}
            >
              {resolved === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </header>

          <main className="kk-content">
            {page === 'dashboard' ? (
              <Dashboard
                recents={recents}
                favorites={favorites}
                captureDisabled={blocked}
                onOpen={(id) => void openModule(id)}
                onToggleFavorite={(id) => void toggleFavorite(id).then(setFavorites)}
                onCapture={() => void captureView()}
                onPick={() => void pickColor()}
                onOpenPalette={() => setPaletteOpen(true)}
                onNotice={(message) => onToast({ message, tone: 'success' })}
              />
            ) : (
              <>
                <PageHeader
                  title={current.name}
                  description={current.description}
                  onCrumb={() => setPage('dashboard')}
                />
                {page === 'screenshot' && <ScreenshotPanel onToast={onToast} />}
                {page === 'color' && <ColorPanel onToast={onToast} initialHex={pickedHex} />}
                {page === 'cookies' && (
                  <CookiesPanel
                    tab={target}
                    onToast={onToast}
                    missingTabHint="Choose a website tab in the header to edit its cookies."
                  />
                )}
                {page === 'json' && <JsonPanel onToast={onToast} />}
                {page === 'settings' && <SettingsPanel />}
                {!current.available && (
                  <EmptyState
                    icon={<ToolGlyph id={current.id} size={18} />}
                    title={current.name}
                    body="This module is not built yet. Screenshot, Color, Cookies, and JSON still work."
                  />
                )}
              </>
            )}
          </main>
          <Toast toast={toast} onDone={() => setToast(null)} />
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            onOpen={(id) => void openModule(id)}
            onCapture={() => void captureView()}
            onPick={() => void pickColor()}
            captureDisabled={blocked}
          />
        </div>
      </div>
    </TargetTabProvider>
  )
}
