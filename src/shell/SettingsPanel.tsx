import clsx from 'clsx'
import { Monitor, Moon, Sun } from 'lucide-react'
import type { ThemeSetting } from '../lib/preferences'
import { useTheme } from './theme'

const OPTIONS: { id: ThemeSetting; label: string; icon: typeof Sun }[] = [
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'system', label: 'System', icon: Monitor },
]

export function SettingsPanel() {
  const { setting, setSetting } = useTheme()
  const version = chrome.runtime.getManifest().version

  return (
    <div className="kk-stack">
      <section className="kk-card">
        <h2 className="kk-section__label">Appearance</h2>
        <div className="kk-seg" role="radiogroup" aria-label="Theme">
          {OPTIONS.map((option) => {
            const Icon = option.icon
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={setting === option.id}
                className={clsx('kk-seg__btn', setting === option.id && 'is-active')}
                onClick={() => setSetting(option.id)}
              >
                <Icon size={14} strokeWidth={1.75} />
                {option.label}
              </button>
            )
          })}
        </div>
        <p className="kk-muted">Dark is the default. System follows this device.</p>
      </section>
      <p className="kk-muted">KaamKit {version}</p>
    </div>
  )
}
