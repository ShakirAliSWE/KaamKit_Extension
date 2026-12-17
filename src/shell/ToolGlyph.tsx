import {
  Braces,
  Camera,
  Clipboard,
  Cookie,
  LayoutDashboard,
  Pipette,
  ScanSearch,
  Settings,
  StickyNote,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type { ModuleId } from '../lib/tools'

const ICONS: Record<ModuleId, LucideIcon> = {
  dashboard: LayoutDashboard,
  screenshot: Camera,
  color: Pipette,
  cookies: Cookie,
  json: Braces,
  clipboard: Clipboard,
  inspector: ScanSearch,
  toolbox: Wrench,
  snippets: StickyNote,
  settings: Settings,
}

export function ToolGlyph({ id, size = 16 }: { id: ModuleId; size?: number }) {
  const Icon = ICONS[id]
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />
}
