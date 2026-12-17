/**
 * Full-page capture helpers run from the service worker via
 * chrome.scripting.executeScript (scroll metrics + scrollTo).
 * Kept here as the content-side contract for that flow.
 */

export interface PageMetrics {
  scrollWidth: number
  scrollHeight: number
  viewportWidth: number
  viewportHeight: number
  devicePixelRatio: number
}

export function readPageMetrics(): PageMetrics {
  const doc = document.documentElement
  const body = document.body
  return {
    scrollWidth: Math.max(doc.scrollWidth, body?.scrollWidth ?? 0),
    scrollHeight: Math.max(doc.scrollHeight, body?.scrollHeight ?? 0),
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    devicePixelRatio: window.devicePixelRatio || 1,
  }
}
