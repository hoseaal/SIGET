const BASE_URL = '/api/sigea'
const TOKEN_KEY = 'sigea_token'

export function getToken () {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken (token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken () {
  localStorage.removeItem(TOKEN_KEY)
}

let unauthorizedHandler = null

export function onUnauthorized (handler) {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null
  }
}

async function parseError (res) {
  let message = `Error HTTP ${res.status}`
  try {
    const data = await res.json()
    message = data.error || data.message || message
  } catch (_) {
    // respuesta no JSON
  }
  const error = new Error(message)
  error.status = res.status
  return error
}

async function request (path, options = {}) {
  const token = getToken()
  const hasBody = options.body !== undefined
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (res.status === 401) {
    clearToken()
    if (unauthorizedHandler) unauthorizedHandler()
  }

  if (!res.ok) throw await parseError(res)

  if (res.status === 204) return null

  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) return res.json()
  return res
}

export function toQuery (params = {}) {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, value)
    }
  }

  const query = search.toString()
  return query ? `?${query}` : ''
}

const api = {
  get: (path) => request(path),
  post: (path, data) => request(path, { method: 'POST', body: JSON.stringify(data) }),
  put: (path, data) => request(path, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (path) => request(path, { method: 'DELETE' }),
}

export default api
