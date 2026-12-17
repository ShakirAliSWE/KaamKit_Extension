export type ToolId = 'screenshot' | 'color' | 'cookies' | 'json'

export type CookieSameSite = 'no_restriction' | 'lax' | 'strict' | 'unspecified'

export interface CookieFormData {
  name: string
  value: string
  domain: string
  path: string
  secure: boolean
  httpOnly: boolean
  sameSite: CookieSameSite
  expirationDate?: number
  url: string
}

export type BgRequest =
  | { type: 'GET_ACTIVE_TAB' }
  | { type: 'CAPTURE_VISIBLE'; tabId?: number }
  | { type: 'START_AREA_SELECT'; tabId?: number }
  | { type: 'CAPTURE_FULL_PAGE'; tabId?: number }
  | { type: 'GET_COOKIES'; url: string }
  | { type: 'SET_COOKIE'; cookie: CookieFormData }
  | { type: 'REMOVE_COOKIE'; url: string; name: string }
  | { type: 'DOWNLOAD_DATA_URL'; dataUrl: string; filename: string }

export type BgResponse =
  | { ok: true; data?: unknown }
  | { ok: false; error: string }

export interface TabInfo {
  id: number
  windowId: number
  url: string
  title: string
  hostname: string
}
