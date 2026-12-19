const BASE = import.meta.env.VITE_API_URL || ''
const ACCESS = 'bm_access'
const REFRESH = 'bm_refresh'

export const tokens = {
  get access() { return localStorage.getItem(ACCESS) },
  get refresh() { return localStorage.getItem(REFRESH) },
  set({ access, refresh }) {
    if (access) localStorage.setItem(ACCESS, access)
    if (refresh) localStorage.setItem(REFRESH, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS)
    localStorage.removeItem(REFRESH)
  },
}

export class ApiError extends Error {
  constructor(status, data) {
    super(errorText(data) || `Ошибка ${status}`)
    this.status = status
    this.data = data
  }
}

/** Превращает ответ DRF с ошибками в одну читаемую строку. */
export function errorText(data) {
  if (!data) return ''
  if (typeof data === 'string') return data
  if (data.detail) return data.detail
  return Object.values(data)
    .flat()
    .map((v) => (typeof v === 'string' ? v : errorText(v)))
    .join(' ')
}

let refreshing = null
async function refreshAccess() {
  if (!tokens.refresh) return false
  refreshing ??= fetch(`${BASE}/api/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: tokens.refresh }),
  })
    .then(async (r) => {
      if (!r.ok) return false
      tokens.set(await r.json())
      return true
    })
    .catch(() => false)
    .finally(() => { refreshing = null })
  return refreshing
}

export let onUnauthorized = () => {}
export function setUnauthorizedHandler(fn) { onUnauthorized = fn }

export async function api(path, { method = 'GET', body, params, auth = true } = {}) {
  const url = new URL(`${BASE}/api${path}`, window.location.origin)
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v)
  })

  const send = () => {
    const headers = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (auth && tokens.access) headers.Authorization = `Bearer ${tokens.access}`
    return fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  }

  let res = await send()
  if (res.status === 401 && auth) {
    if (await refreshAccess()) {
      res = await send()
    }
    if (res.status === 401) {
      tokens.clear()
      onUnauthorized()
    }
  }

  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data)
  return data
}
