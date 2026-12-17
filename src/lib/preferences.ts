import { isModuleId, type ModuleId } from './tools'

export type ThemeSetting = 'dark' | 'light' | 'system'

const THEME_KEY = 'kaamkit_theme'
const THEME_MIRROR = 'kaamkit-theme'
const RECENTS_KEY = 'kaamkit_recent_tools'
const FAVORITES_KEY = 'kaamkit_favorite_tools'
const RECENT_LIMIT = 5

export function resolveTheme(setting: ThemeSetting): 'dark' | 'light' {
  if (setting === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return setting
}

export function applyTheme(mode: 'dark' | 'light'): void {
  document.documentElement.dataset.theme = mode
  document.documentElement.style.colorScheme = mode
}

export function watchSystemTheme(onChange: () => void): () => void {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const listener = () => onChange()
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}

function mirrorTheme(setting: ThemeSetting): void {
  try {
    localStorage.setItem(THEME_MIRROR, setting)
  } catch {
    // The extension page can still theme itself from chrome.storage.
  }
}

export async function getThemeSetting(): Promise<ThemeSetting> {
  const data = await chrome.storage.local.get(THEME_KEY)
  const value = data[THEME_KEY]
  if (value === 'light' || value === 'dark' || value === 'system') return value
  return 'dark'
}

export async function setThemeSetting(setting: ThemeSetting): Promise<void> {
  mirrorTheme(setting)
  await chrome.storage.local.set({ [THEME_KEY]: setting })
}

function readIds(value: unknown): ModuleId[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<ModuleId>()
  const ids: ModuleId[] = []
  for (const item of value) {
    if (typeof item !== 'string' || !isModuleId(item) || seen.has(item)) continue
    if (item === 'dashboard' || item === 'settings') continue
    seen.add(item)
    ids.push(item)
  }
  return ids
}

export async function getRecentTools(): Promise<ModuleId[]> {
  const data = await chrome.storage.local.get(RECENTS_KEY)
  return readIds(data[RECENTS_KEY]).slice(0, RECENT_LIMIT)
}

export async function touchRecent(id: ModuleId): Promise<ModuleId[]> {
  if (id === 'dashboard' || id === 'settings') return getRecentTools()
  const current = await getRecentTools()
  const next = [id, ...current.filter((item) => item !== id)].slice(0, RECENT_LIMIT)
  await chrome.storage.local.set({ [RECENTS_KEY]: next })
  return next
}

export async function getFavorites(): Promise<ModuleId[]> {
  const data = await chrome.storage.local.get(FAVORITES_KEY)
  return readIds(data[FAVORITES_KEY])
}

export async function toggleFavorite(id: ModuleId): Promise<ModuleId[]> {
  const current = await getFavorites()
  const next = current.includes(id)
    ? current.filter((item) => item !== id)
    : [...current, id]
  await chrome.storage.local.set({ [FAVORITES_KEY]: next })
  return next
}
