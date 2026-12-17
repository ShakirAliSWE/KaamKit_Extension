import type { TabInfo } from './types'

export const WORKSPACE_TAB_KEY = 'kaamkit_workspace_tab'

export function readTabInfo(tab: chrome.tabs.Tab): TabInfo | null {
  if (tab.id == null || tab.windowId == null || !tab.url) return null
  let hostname = tab.url
  try {
    hostname = new URL(tab.url).hostname
  } catch {
    hostname = tab.url
  }
  return {
    id: tab.id,
    windowId: tab.windowId,
    url: tab.url,
    title: tab.title ?? '',
    hostname,
  }
}

export function isWebTab(tab: TabInfo): boolean {
  return tab.url.startsWith('http://') || tab.url.startsWith('https://')
}

export async function listWebTabs(): Promise<TabInfo[]> {
  const tabs = await chrome.tabs.query({})
  const pages: TabInfo[] = []
  for (const tab of tabs) {
    const info = readTabInfo(tab)
    if (info && isWebTab(info)) pages.push(info)
  }
  return pages
}

export async function saveWorkspaceTab(tab: TabInfo): Promise<void> {
  await chrome.storage.session.set({ [WORKSPACE_TAB_KEY]: tab })
}

export async function loadWorkspaceTab(): Promise<TabInfo | null> {
  const data = await chrome.storage.session.get(WORKSPACE_TAB_KEY)
  const saved = data[WORKSPACE_TAB_KEY] as Partial<TabInfo> | undefined
  if (saved?.id == null) return null
  try {
    const fresh = await chrome.tabs.get(saved.id)
    const info = readTabInfo(fresh)
    if (!info || !isWebTab(info)) return null
    return info
  } catch {
    return null
  }
}
