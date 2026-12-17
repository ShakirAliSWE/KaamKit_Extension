import clsx from 'clsx'
import { Star } from 'lucide-react'
import type { ModuleDef, ModuleId } from '../lib/tools'
import { ToolGlyph } from './ToolGlyph'

export function ModuleList({
  tools,
  favorites,
  onOpen,
  onToggleFavorite,
}: {
  tools: ModuleDef[]
  favorites: ModuleId[]
  onOpen: (id: ModuleId) => void
  onToggleFavorite: (id: ModuleId) => void
}) {
  return (
    <div className="kk-tool-list">
      {tools.map((tool) => {
        const starred = favorites.includes(tool.id)
        return (
          <div key={tool.id} className="kk-tool">
            <button type="button" className="kk-tool__open" onClick={() => onOpen(tool.id)}>
              <span className="kk-tool__icon">
                <ToolGlyph id={tool.id} />
              </span>
              <span className="kk-tool__body">
                <span className="kk-tool__name">{tool.name}</span>
                <span className="kk-tool__desc">{tool.description}</span>
              </span>
            </button>
            {!tool.available && <span className="kk-tool__meta">Not built yet</span>}
            <button
              type="button"
              className={clsx('kk-icon-btn', starred && 'is-on')}
              aria-label={starred ? `Unstar ${tool.name}` : `Star ${tool.name}`}
              aria-pressed={starred}
              onClick={() => onToggleFavorite(tool.id)}
            >
              <Star size={14} strokeWidth={1.75} fill={starred ? 'currentColor' : 'none'} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
