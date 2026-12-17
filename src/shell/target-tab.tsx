import { createContext, useContext, type ReactNode } from 'react'
import type { TabInfo } from '../lib/types'

export type TargetSelection = { scope: 'active' } | { scope: 'fixed'; tab: TabInfo | null }

const TargetTabContext = createContext<TargetSelection>({ scope: 'active' })

export function TargetTabProvider({
  value,
  children,
}: {
  value: TargetSelection
  children: ReactNode
}) {
  return <TargetTabContext.Provider value={value}>{children}</TargetTabContext.Provider>
}

export function useTargetSelection(): TargetSelection {
  return useContext(TargetTabContext)
}

export function selectedTabId(selection: TargetSelection): number | undefined {
  if (selection.scope === 'active') return undefined
  return selection.tab?.id
}

export function captureNeedsTab(selection: TargetSelection): boolean {
  return selection.scope === 'fixed' && !selection.tab
}
