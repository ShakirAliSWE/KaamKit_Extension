import { useEffect, useState } from 'react'
import { readRecentColors } from '../lib/colors'
import { copyText } from '../lib/messaging'
import {
  filterModules,
  getModule,
  modulesInCategory,
  QUICK_ACTIONS,
  TOOL_CATEGORIES,
  type ModuleDef,
  type ModuleId,
} from '../lib/tools'
import { EmptyState } from './EmptyState'
import { ModuleList } from './ModuleList'
import { SearchField } from './SearchField'
import { ToolGlyph } from './ToolGlyph'

export function ToolBrowser({
  query,
  onQuery,
  searchable,
  recents,
  favorites,
  onOpen,
  onToggleFavorite,
  onCapture,
  onPick,
  onCopyColor,
  captureDisabled = false,
  showMedia = false,
  showSearch = true,
}: {
  query: string
  onQuery: (value: string) => void
  searchable: ModuleDef[]
  recents: ModuleId[]
  favorites: ModuleId[]
  onOpen: (id: ModuleId) => void
  onToggleFavorite: (id: ModuleId) => void
  onCapture: () => void
  onPick: () => void
  onCopyColor?: (hex: string) => void
  captureDisabled?: boolean
  showMedia?: boolean
  showSearch?: boolean
}) {
  const matches = filterModules(query, searchable)
  const [shot, setShot] = useState<string | null>(null)
  const [colors, setColors] = useState<string[]>([])

  useEffect(() => {
    if (!showMedia) return
    void chrome.storage.local.get(['kaamkit_last_screenshot']).then((data) => {
      setShot(typeof data.kaamkit_last_screenshot === 'string' ? data.kaamkit_last_screenshot : null)
    })
    void readRecentColors().then(setColors)
  }, [showMedia])

  const quickAction = (id: ModuleId) => {
    if (id === 'screenshot') onCapture()
    else if (id === 'color') onPick()
    else onOpen(id)
  }

  return (
    <div className="kk-stack">
      {showSearch && (
        <SearchField
          value={query}
          onChange={onQuery}
          onSubmit={() => {
            const first = matches[0]
            if (first) onOpen(first.id)
          }}
        />
      )}

      {query.trim() ? (
        <section className="kk-section">
          <h2 className="kk-section__label">Results</h2>
          {matches.length === 0 ? (
            <EmptyState title="No matching tools" body={`Nothing in KaamKit matches “${query.trim()}”.`} />
          ) : (
            <ModuleList
              tools={matches}
              favorites={favorites}
              onOpen={onOpen}
              onToggleFavorite={onToggleFavorite}
            />
          )}
        </section>
      ) : (
        <>
          <section className="kk-section">
            <h2 className="kk-section__label">Quick actions</h2>
            <div className="kk-quick">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  className="kk-quick__btn"
                  disabled={action.id === 'screenshot' && captureDisabled}
                  onClick={() => quickAction(action.id)}
                >
                  <span className="kk-quick__icon">
                    <ToolGlyph id={action.id} size={15} />
                  </span>
                  {action.label}
                </button>
              ))}
            </div>
            {captureDisabled && (
              <p className="kk-note">Choose a website tab before capturing.</p>
            )}
          </section>

          <section className="kk-section">
            <h2 className="kk-section__label">Recent</h2>
            {recents.length === 0 ? (
              <p className="kk-note">Tools you open will show up here.</p>
            ) : (
              <div className="kk-quick">
                {recents.map((id) => {
                  const tool = getModule(id)
                  return (
                    <button key={id} type="button" className="kk-quick__btn" onClick={() => onOpen(id)}>
                      <span className="kk-quick__icon">
                        <ToolGlyph id={id} size={15} />
                      </span>
                      {tool.short}
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          <section className="kk-section">
            <h2 className="kk-section__label">Favorites</h2>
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

          {showMedia && shot && (
            <section className="kk-section">
              <h2 className="kk-section__label">Last capture</h2>
              <div className="kk-preview">
                <img className="kk-shot" src={shot} alt="Last screenshot" />
                <button type="button" className="kk-btn" onClick={() => onOpen('screenshot')}>
                  Open Screenshot Studio
                </button>
              </div>
            </section>
          )}

          {showMedia && colors.length > 0 && (
            <section className="kk-section">
              <h2 className="kk-section__label">Recent colors</h2>
              <div className="kk-swatch-row">
                {colors.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className="kk-mini-swatch"
                    style={{ background: hex }}
                    title={`Copy ${hex}`}
                    aria-label={`Copy ${hex}`}
                    onClick={() => {
                      void copyText(hex).then(() => onCopyColor?.(hex))
                    }}
                  />
                ))}
              </div>
            </section>
          )}

          <section className="kk-section">
            <h2 className="kk-section__label">All tools</h2>
            <div className="kk-cats">
              {TOOL_CATEGORIES.map((category) => (
                <div key={category}>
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
        </>
      )}
    </div>
  )
}
