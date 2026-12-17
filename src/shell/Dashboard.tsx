import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import {
  getClipboardItems,
  getRecentScreenshots,
  commandShortcutLabel,
  type ClipboardItem,
  type StoredShot,
} from '../lib/activity'
import { copyText } from '../lib/messaging'
import { getModule, modulesInCategory, QUICK_ACTIONS, TOOL_CATEGORIES, type ModuleId } from '../lib/tools'
import { ModuleList } from './ModuleList'
import { ToolGlyph } from './ToolGlyph'

function shotLabel(kind: StoredShot['kind']): string {
  if (kind === 'visible') return 'Visible'
  if (kind === 'area') return 'Selection'
  return 'Full page'
}

function when(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(timestamp)
}

export function Dashboard({
  recents,
  favorites,
  onOpen,
  onToggleFavorite,
  onCapture,
  onPick,
  onOpenPalette,
  onNotice,
  captureDisabled = false,
}: {
  recents: ModuleId[]
  favorites: ModuleId[]
  onOpen: (id: ModuleId) => void
  onToggleFavorite: (id: ModuleId) => void
  onCapture: () => void
  onPick: () => void
  onOpenPalette: () => void
  onNotice?: (message: string) => void
  captureDisabled?: boolean
}) {
  const [shots, setShots] = useState<StoredShot[]>([])
  const [clips, setClips] = useState<ClipboardItem[]>([])

  useEffect(() => {
    const load = () => {
      void getRecentScreenshots().then(setShots)
      void getClipboardItems().then(setClips)
    }
    load()
    const onChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== 'local') return
      if (changes.kaamkit_recent_screenshots || changes.kaamkit_clipboard_items) load()
    }
    chrome.storage.onChanged.addListener(onChange)
    return () => chrome.storage.onChanged.removeListener(onChange)
  }, [])

  const runQuick = (id: ModuleId) => {
    if (id === 'screenshot') onCapture()
    else if (id === 'color') onPick()
    else onOpen(id)
  }

  return (
    <div className="kk-stack">
      <header className="kk-welcome">
        <div className="kk-brand">
          <span className="kk-brand__mark" aria-hidden="true" />
          <div className="kk-brand__copy">
            <h1 className="kk-brand__name">KaamKit</h1>
            <p className="kk-brand__tag">Your Everyday Developer Toolkit</p>
          </div>
        </div>
        <p className="kk-welcome__lead">All-in-one developer productivity workspace.</p>
      </header>

      <button type="button" className="kk-command" onClick={onOpenPalette}>
        <Search size={15} strokeWidth={1.75} />
        <span>Search tools and actions</span>
        <kbd>{commandShortcutLabel()}</kbd>
      </button>

      <section className="kk-section">
        <h2 className="kk-section__label">Quick actions</h2>
        <div className="kk-quick kk-quick--wide">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.id}
              type="button"
              className="kk-quick__btn"
              disabled={action.id === 'screenshot' && captureDisabled}
              onClick={() => runQuick(action.id)}
            >
              <span className="kk-quick__icon">
                <ToolGlyph id={action.id} size={15} />
              </span>
              {action.label}
            </button>
          ))}
        </div>
        {captureDisabled && <p className="kk-note">Choose a website tab before taking a screenshot.</p>}
      </section>

      <section className="kk-section">
        <h2 className="kk-section__label">Favorite tools</h2>
        {favorites.length === 0 ? (
          <p className="kk-note">Star a tool to keep it here.</p>
        ) : (
          <ModuleList
            tools={favorites.map((id) => getModule(id))}
            favorites={favorites}
            onOpen={onOpen}
            onToggleFavorite={onToggleFavorite}
          />
        )}
      </section>

      <section className="kk-section">
        <h2 className="kk-section__label">Recently used</h2>
        {recents.length === 0 ? (
          <p className="kk-note">Tools you open will show up here.</p>
        ) : (
          <div className="kk-quick kk-quick--wide">
            {recents.map((id) => {
              const tool = getModule(id)
              return (
                <button key={id} type="button" className="kk-quick__btn" onClick={() => onOpen(id)}>
                  <span className="kk-quick__icon">
                    <ToolGlyph id={id} size={15} />
                  </span>
                  {tool.name}
                </button>
              )
            })}
          </div>
        )}
      </section>

      <section className="kk-section">
        <h2 className="kk-section__label">Recent screenshots</h2>
        {shots.length === 0 ? (
          <p className="kk-note">Screenshots you take will show up here.</p>
        ) : (
          <div className="kk-shot-grid">
            {shots.map((shot) => (
              <button key={shot.id} type="button" className="kk-shot-card" onClick={() => onOpen('screenshot')}>
                <img src={shot.dataUrl} alt="" />
                <span>
                  {shotLabel(shot.kind)} · {when(shot.createdAt)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="kk-section">
        <h2 className="kk-section__label">Clipboard</h2>
        {clips.length === 0 ? (
          <p className="kk-note">No clipboard items yet.</p>
        ) : (
          <div className="kk-stack">
            {clips.map((item) => (
              <button
                key={item.id}
                type="button"
                className="kk-clip"
                onClick={() => {
                  void copyText(item.text).then(() => onNotice?.('Copied'))
                }}
              >
                <span className="kk-clip__text">{item.text}</span>
                <span className="kk-tool__meta">{when(item.createdAt)}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="kk-section">
        <h2 className="kk-section__label">All tools</h2>
        <div className="kk-cats">
          {TOOL_CATEGORIES.map((category) => (
            <div key={category} className="kk-card">
              <h3 className="kk-section__label">{category}</h3>
              <ModuleList
                tools={modulesInCategory(category)}
                favorites={favorites}
                onOpen={onOpen}
                onToggleFavorite={onToggleFavorite}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
