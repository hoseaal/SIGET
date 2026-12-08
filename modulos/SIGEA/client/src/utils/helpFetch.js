const BASE_URL = '/api/sigea'
export const TOKEN_KEY = 'sigea_token'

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
  const isFormData = options.body instanceof FormData
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    cache: 'no-store',
    headers: {
      ...(hasBody && !isFormData ? { 'Content-Type': 'application/json' } : {}),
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

function fileNameFromDisposition (disposition, fallback) {
  if (!disposition) return fallback

  const utf8 = disposition.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1])
    } catch (_) {
      return utf8[1]
    }
  }

  const simple = disposition.match(/filename="?([^";]+)"?/i)
  return simple ? simple[1] : fallback
}

export async function downloadFile (path, fallbackName = 'archivo') {
  const token = getToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    cache: 'no-store',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })

  if (res.status === 401) {
    clearToken()
    if (unauthorizedHandler) unauthorizedHandler()
  }

  if (!res.ok) throw await parseError(res)

  const blob = await res.blob()
  const disposition = res.headers.get('content-disposition') || ''
  const fileName = fileNameFromDisposition(disposition, fallbackName)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

const api = {
  get: (path) => request(path),
  post: (path, data) => request(path, { method: 'POST', body: JSON.stringify(data) }),
  put: (path, data) => request(path, { method: 'PUT', body: JSON.stringify(data) }),
  patch: (path, data) => request(path, {
    method: 'PATCH',
    body: data === undefined ? undefined : JSON.stringify(data),
  }),
  postForm: (path, formData) => request(path, { method: 'POST', body: formData }),
  putForm: (path, formData) => request(path, { method: 'PUT', body: formData }),
  delete: (path, data) => request(path, {
    method: 'DELETE',
    body: data === undefined ? undefined : JSON.stringify(data),
  }),
}

export default api
