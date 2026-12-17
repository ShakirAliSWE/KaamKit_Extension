import { useEffect, useMemo, useRef, useState } from 'react'
import { commandShortcutLabel } from '../lib/activity'
import { filterModules, QUICK_ACTIONS, SEARCHABLE_MODULES, type ModuleId } from '../lib/tools'
import { ToolGlyph } from './ToolGlyph'

interface CommandItem {
  id: string
  label: string
  group: 'Actions' | 'Tools'
  run: () => void
  moduleId?: ModuleId
}

export function CommandPalette({
  open,
  onClose,
  onOpen,
  onCapture,
  onPick,
  captureDisabled = false,
}: {
  open: boolean
  onClose: () => void
  onOpen: (id: ModuleId) => void
  onCapture: () => void
  onPick: () => void
  captureDisabled?: boolean
}) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    const actions: CommandItem[] = QUICK_ACTIONS.filter((action) =>
      action.label.toLowerCase().includes(q),
    ).map((action) => ({
      id: `action-${action.id}`,
      label: action.label,
      group: 'Actions',
      moduleId: action.id,
      run: () => {
        if (action.id === 'screenshot') onCapture()
        else if (action.id === 'color') onPick()
        else onOpen(action.id)
      },
    }))
    const tools: CommandItem[] = filterModules(query, SEARCHABLE_MODULES).map((mod) => ({
      id: `tool-${mod.id}`,
      label: mod.name,
      group: 'Tools',
      moduleId: mod.id,
      run: () => onOpen(mod.id),
    }))
    return [...actions, ...tools]
  }, [onCapture, onOpen, onPick, query])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActive(0)
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus())
    return () => window.cancelAnimationFrame(frame)
  }, [open])

  useEffect(() => {
    setActive(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActive((index) => (items.length === 0 ? 0 : (index + 1) % items.length))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActive((index) => (items.length === 0 ? 0 : (index - 1 + items.length) % items.length))
      } else if (event.key === 'Enter') {
        event.preventDefault()
        const item = items[active]
        if (!item) return
        if (item.moduleId === 'screenshot' && item.group === 'Actions' && captureDisabled) return
        item.run()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, captureDisabled, items, onClose, open])

  if (!open) return null

  let lastGroup = ''

  return (
    <div className="kk-palette" role="presentation" onMouseDown={onClose}>
      <div
        className="kk-palette__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <label className="kk-search">
          <span className="kk-muted">{commandShortcutLabel()}</span>
          <input
            ref={inputRef}
            value={query}
            placeholder="Search tools and actions"
            aria-label="Search tools and actions"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="kk-palette__list" role="listbox" aria-label="Commands">
          {items.length === 0 ? (
            <p className="kk-note">No tools match that search.</p>
          ) : (
            items.map((item, index) => {
              const showGroup = item.group !== lastGroup
              lastGroup = item.group
              const disabled = item.group === 'Actions' && item.moduleId === 'screenshot' && captureDisabled
              return (
                <div key={item.id}>
                  {showGroup && <div className="kk-section__label">{item.group}</div>}
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === active}
                    className={index === active ? 'kk-palette__item is-active' : 'kk-palette__item'}
                    disabled={disabled}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => {
                      if (disabled) return
                      item.run()
                      onClose()
                    }}
                  >
                    {item.moduleId && <ToolGlyph id={item.moduleId} size={15} />}
                    <span>{item.label}</span>
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

export function useCommandShortcut(onToggle: () => void): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onToggle()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onToggle])
}
