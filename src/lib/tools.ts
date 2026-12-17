export type ModuleId =
  | 'dashboard'
  | 'screenshot'
  | 'color'
  | 'cookies'
  | 'json'
  | 'clipboard'
  | 'inspector'
  | 'toolbox'
  | 'snippets'
  | 'settings'

export interface ModuleDef {
  id: ModuleId
  name: string
  short: string
  description: string
  keywords: string[]
  available: boolean
  quick?: boolean
  category?: 'Capture' | 'Site' | 'Utilities'
}

export const MODULES: ModuleDef[] = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    short: 'Home',
    description: 'All-in-one developer productivity workspace.',
    keywords: ['home', 'start'],
    available: true,
  },
  {
    id: 'screenshot',
    name: 'Screenshot Studio',
    short: 'Shot',
    description: 'Capture the viewport, a selection, or the full page.',
    keywords: ['capture', 'screen', 'snip', 'screenshot'],
    available: true,
    quick: true,
    category: 'Capture',
  },
  {
    id: 'color',
    name: 'Color',
    short: 'Color',
    description: 'Pick a pixel and copy HEX, RGB, or HSL.',
    keywords: ['eyedropper', 'hex', 'rgb', 'hsl', 'palette'],
    available: true,
    quick: true,
    category: 'Capture',
  },
  {
    id: 'json',
    name: 'JSON',
    short: 'JSON',
    description: 'Format, minify, validate, and copy JSON.',
    keywords: ['format', 'minify', 'validate'],
    available: true,
    quick: true,
    category: 'Utilities',
  },
  {
    id: 'clipboard',
    name: 'Clipboard Manager',
    short: 'Clipboard',
    description: 'Keep a local history of things you copy.',
    keywords: ['paste', 'copy', 'clip'],
    available: false,
    category: 'Utilities',
  },
  {
    id: 'inspector',
    name: 'Website Inspector',
    short: 'Inspect',
    description: 'Inspect structure, type, and spacing on the page.',
    keywords: ['dom', 'css', 'inspect'],
    available: false,
    category: 'Site',
  },
  {
    id: 'toolbox',
    name: 'Developer Toolbox',
    short: 'Toolbox',
    description: 'Encoders, hashes, time, and other small helpers.',
    keywords: ['base64', 'uuid', 'hash', 'jwt'],
    available: false,
    category: 'Utilities',
  },
  {
    id: 'cookies',
    name: 'Cookie Manager',
    short: 'Cookies',
    description: 'View, add, edit, and delete cookies for a website tab.',
    keywords: ['cookie', 'session'],
    available: true,
    category: 'Site',
  },
  {
    id: 'snippets',
    name: 'Snippet Manager',
    short: 'Snippets',
    description: 'Save text you reuse.',
    keywords: ['notes', 'snippet'],
    available: false,
    category: 'Utilities',
  },
  {
    id: 'settings',
    name: 'Settings',
    short: 'Settings',
    description: 'Theme and workspace preferences.',
    keywords: ['theme', 'dark', 'light', 'preferences'],
    available: true,
  },
]

const MODULE_MAP = new Map(MODULES.map((mod) => [mod.id, mod]))

export function isModuleId(value: string): value is ModuleId {
  return MODULE_MAP.has(value as ModuleId)
}

export function getModule(id: ModuleId): ModuleDef {
  const mod = MODULE_MAP.get(id)
  if (!mod) throw new Error(`Unknown module: ${id}`)
  return mod
}

const NAV_ORDER: ModuleId[] = [
  'dashboard',
  'screenshot',
  'clipboard',
  'inspector',
  'toolbox',
  'cookies',
  'snippets',
  'settings',
]

export const WORKSPACE_NAV = NAV_ORDER.map((id) => getModule(id))

export const POPUP_MODULES = MODULES.filter(
  (mod) => mod.id !== 'dashboard' && mod.id !== 'settings',
)

export const SEARCHABLE_MODULES = MODULES.filter((mod) => mod.id !== 'dashboard')

export const TOOL_CATEGORIES = ['Capture', 'Site', 'Utilities'] as const

export function modulesInCategory(category: (typeof TOOL_CATEGORIES)[number]): ModuleDef[] {
  return MODULES.filter((mod) => mod.category === category)
}

export const QUICK_ACTIONS: { id: ModuleId; label: string }[] = [
  { id: 'screenshot', label: 'Take Screenshot' },
  { id: 'color', label: 'Pick Color' },
  { id: 'json', label: 'Format JSON' },
  { id: 'clipboard', label: 'Open Clipboard' },
  { id: 'inspector', label: 'Inspect Website' },
]

export function filterModules(query: string, modules: ModuleDef[]): ModuleDef[] {
  const q = query.trim().toLowerCase()
  if (!q) return modules
  return modules.filter((mod) =>
    [mod.name, mod.short, mod.description, ...mod.keywords].some((value) =>
      value.toLowerCase().includes(q),
    ),
  )
}
