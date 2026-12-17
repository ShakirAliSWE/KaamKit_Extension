import { useCallback, useEffect, useState } from 'react'
import { Plus, RefreshCw, Trash2 } from 'lucide-react'
import { sendMessage } from '../../lib/messaging'
import type { CookieFormData, CookieSameSite, TabInfo } from '../../lib/types'
import type { ToastState } from './Toast'

interface CookiesPanelProps {
  tab: TabInfo | null
  onToast: (toast: ToastState) => void
  missingTabHint?: string
}

type EditorMode = 'closed' | 'add' | 'edit'

const emptyForm = (tab: TabInfo | null): CookieFormData => {
  let domain = ''
  try {
    domain = tab ? new URL(tab.url).hostname : ''
  } catch {
    domain = ''
  }
  return {
    name: '',
    value: '',
    domain,
    path: '/',
    secure: tab?.url.startsWith('https') ?? false,
    httpOnly: false,
    sameSite: 'lax',
    url: tab?.url ?? '',
  }
}

export function CookiesPanel({ tab, onToast, missingTabHint }: CookiesPanelProps) {
  const [cookies, setCookies] = useState<chrome.cookies.Cookie[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState<EditorMode>('closed')
  const [form, setForm] = useState<CookieFormData>(() => emptyForm(tab))
  const [session, setSession] = useState(true)

  const load = useCallback(async () => {
    if (!tab?.url) return
    setLoading(true)
    try {
      const list = await sendMessage<chrome.cookies.Cookie[]>({
        type: 'GET_COOKIES',
        url: tab.url,
      })
      setCookies(
        [...list].sort((a, b) => a.name.localeCompare(b.name)),
      )
    } catch (err) {
      onToast({
        message: err instanceof Error ? err.message : 'Failed to load cookies',
        tone: 'error',
      })
    } finally {
      setLoading(false)
    }
  }, [tab, onToast])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (mode === 'closed') {
      setForm(emptyForm(tab))
      setSession(true)
    }
  }, [tab, mode])

  const openAdd = () => {
    setForm(emptyForm(tab))
    setSession(true)
    setMode('add')
  }

  const openEdit = (cookie: chrome.cookies.Cookie) => {
    setForm({
      name: cookie.name,
      value: cookie.value,
      domain: cookie.domain,
      path: cookie.path,
      secure: cookie.secure,
      httpOnly: cookie.httpOnly,
      sameSite: (cookie.sameSite as CookieSameSite) || 'unspecified',
      expirationDate: cookie.expirationDate,
      url: tab?.url ?? '',
    })
    setSession(!cookie.expirationDate)
    setMode('edit')
  }

  const save = async () => {
    if (!tab?.url) return
    if (!form.name.trim()) {
      onToast({ message: 'Name is required', tone: 'error' })
      return
    }

    const payload: CookieFormData = {
      ...form,
      url: tab.url,
      // Chrome requires Secure when SameSite=None
      secure:
        form.sameSite === 'no_restriction' ? true : form.secure,
      expirationDate: session
        ? undefined
        : form.expirationDate ?? Math.floor(Date.now() / 1000) + 86400 * 30,
    }

    try {
      await sendMessage({ type: 'SET_COOKIE', cookie: payload })
      onToast({ message: mode === 'add' ? 'Cookie added' : 'Cookie updated', tone: 'success' })
      setMode('closed')
      await load()
    } catch (err) {
      onToast({
        message: err instanceof Error ? err.message : 'Save failed',
        tone: 'error',
      })
    }
  }

  const remove = async (cookie: chrome.cookies.Cookie) => {
    if (!tab?.url) return
    try {
      // Prefer cookie's own URL construction
      const protocol = cookie.secure ? 'https:' : 'http:'
      const host = cookie.domain.startsWith('.')
        ? cookie.domain.slice(1)
        : cookie.domain
      const url = `${protocol}//${host}${cookie.path || '/'}`
      await sendMessage({ type: 'REMOVE_COOKIE', url, name: cookie.name })
      onToast({ message: 'Cookie deleted', tone: 'success' })
      await load()
    } catch (err) {
      onToast({
        message: err instanceof Error ? err.message : 'Delete failed',
        tone: 'error',
      })
    }
  }

  const needle = query.trim().toLowerCase()
  const visibleCookies = needle
    ? cookies.filter((cookie) =>
        [cookie.name, cookie.domain, cookie.value].some((part) =>
          part.toLowerCase().includes(needle),
        ),
      )
    : cookies

  if (!tab) {
    return (
      <div className="kk-panel">
        <p className="kk-note">{missingTabHint ?? 'No active tab.'}</p>
      </div>
    )
  }

  if (mode !== 'closed') {
    return (
      <div className="kk-panel">
        <div className="kk-section-label">
          {mode === 'add' ? 'Add cookie' : 'Edit cookie'}
        </div>

        <label className="kk-field">
          <span>Name</span>
          <input
            value={form.name}
            disabled={mode === 'edit'}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label className="kk-field">
          <span>Value</span>
          <textarea
            rows={3}
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
          />
        </label>
        <label className="kk-field">
          <span>Domain</span>
          <input
            value={form.domain}
            onChange={(e) => setForm({ ...form, domain: e.target.value })}
          />
        </label>
        <label className="kk-field">
          <span>Path</span>
          <input
            value={form.path}
            onChange={(e) => setForm({ ...form, path: e.target.value })}
          />
        </label>
        <label className="kk-field">
          <span>SameSite</span>
          <select
            value={form.sameSite}
            onChange={(e) =>
              setForm({
                ...form,
                sameSite: e.target.value as CookieSameSite,
              })
            }
          >
            <option value="lax">Lax</option>
            <option value="strict">Strict</option>
            <option value="no_restriction">None</option>
            <option value="unspecified">Unspecified</option>
          </select>
        </label>

        <div className="kk-checks">
          <label>
            <input
              type="checkbox"
              checked={form.secure}
              onChange={(e) => setForm({ ...form, secure: e.target.checked })}
            />
            Secure
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.httpOnly}
              onChange={(e) => setForm({ ...form, httpOnly: e.target.checked })}
            />
            HttpOnly
          </label>
          <label>
            <input
              type="checkbox"
              checked={session}
              onChange={(e) => setSession(e.target.checked)}
            />
            Session
          </label>
        </div>

        {!session && (
          <label className="kk-field">
            <span>Expires (unix seconds)</span>
            <input
              type="number"
              value={form.expirationDate ?? Math.floor(Date.now() / 1000) + 86400 * 30}
              onChange={(e) =>
                setForm({
                  ...form,
                  expirationDate: Number(e.target.value) || undefined,
                })
              }
            />
          </label>
        )}

        <div className="kk-row">
          <button type="button" className="kk-btn kk-btn--primary" onClick={() => void save()}>
            Save
          </button>
          <button type="button" className="kk-btn" onClick={() => setMode('closed')}>
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="kk-panel">
      <div className="kk-row kk-row--between">
        <p className="kk-panel__lead kk-panel__lead--tight">
          {loading ? 'Loading…' : `${cookies.length} cookie${cookies.length === 1 ? '' : 's'}`}
        </p>
        <div className="kk-row">
          <button type="button" className="kk-btn kk-btn--sm" onClick={() => void load()}>
            <RefreshCw size={13} strokeWidth={1.75} />
            Refresh
          </button>
          <button type="button" className="kk-btn kk-btn--sm kk-btn--primary" onClick={openAdd}>
            <Plus size={13} strokeWidth={1.75} />
            Add
          </button>
        </div>
      </div>

      <label className="kk-field">
        <span>Filter</span>
        <input
          value={query}
          placeholder="Name, domain, or value"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      <div className="kk-cookie-list" aria-busy={loading}>
        {loading && <p className="kk-loading">Loading cookies…</p>}
        {visibleCookies.length === 0 && !loading && (
          <div className="kk-empty">
            {cookies.length === 0 ? 'No cookies for this URL.' : 'No cookies match that filter.'}
          </div>
        )}
        {visibleCookies.map((cookie) => (
          <div key={`${cookie.domain}|${cookie.path}|${cookie.name}`} className="kk-cookie">
            <div className="kk-cookie__head">
              <strong title={cookie.name}>{cookie.name}</strong>
              <div className="kk-row">
                <button
                  type="button"
                  className="kk-btn kk-btn--sm"
                  onClick={() => openEdit(cookie)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="kk-btn kk-btn--sm kk-btn--danger"
                  onClick={() => void remove(cookie)}
                >
                  <Trash2 size={13} strokeWidth={1.75} />
                  Delete
                </button>
              </div>
            </div>
            <div className="kk-cookie__value" title={cookie.value}>
              {cookie.value || <em>(empty)</em>}
            </div>
            <div className="kk-cookie__meta">
              <span>{cookie.domain}</span>
              <span>{cookie.path}</span>
              {cookie.secure && <span>Secure</span>}
              {cookie.httpOnly && <span>HttpOnly</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
