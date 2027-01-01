// Base URL of the backend. Empty in development: Vite proxies /api and /uploads
// to the backend (see vite.config.js). For production builds set VITE_API_URL,
// e.g. VITE_API_URL=https://api.moheevents.com (a trailing "/api" is accepted and ignored).
export const API_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/(\/api)?\/*$/, '')

/** Turn a stored image path ("/uploads/x.jpg") into a URL the browser can load. */
export function resolveSrc(src) {
  if (!src) return ''
  if (/^(https?:)?\/\//i.test(src) || src.startsWith('blob:') || src.startsWith('data:')) return src
  return `${API_BASE}${src.startsWith('/') ? '' : '/'}${src}`
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function request(path, { method = 'GET', token, json, form, signal } = {}) {
  const headers = {}
  let body
  if (token) headers.Authorization = `Bearer ${token}`
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(json)
  } else if (form) {
    body = form
  }

  let res
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body, signal })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status}).`, res.status)
  return data
}

/** Build a FormData, skipping undefined values. */
export function toForm(fields) {
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue
    if (Array.isArray(value)) value.forEach((v) => form.append(key, v))
    else form.append(key, typeof value === 'boolean' ? String(value) : value)
  }
  return form
}

export const api = {
  content: (opts) => request('/api/content', opts),

  login: (password) => request('/api/auth/login', { method: 'POST', json: { password } }),
  me: (token) => request('/api/auth/me', { token }),

  updateSiteImage: (token, key, fields) =>
    request(`/api/site-images/${encodeURIComponent(key)}`, { method: 'PUT', token, form: toForm(fields) }),
  resetSiteImage: (token, key) =>
    request(`/api/site-images/${encodeURIComponent(key)}/reset`, { method: 'POST', token }),

  setSiteVideo: (token, key, video) =>
    request(`/api/site-images/${encodeURIComponent(key)}/video`, { method: 'PUT', token, form: toForm({ video }) }),
  removeSiteVideo: (token, key) =>
    request(`/api/site-images/${encodeURIComponent(key)}/video`, { method: 'DELETE', token }),

  addGalleryImages: (token, fields) => request('/api/gallery', { method: 'POST', token, form: toForm(fields) }),
  updateGalleryImage: (token, id, fields) =>
    request(`/api/gallery/${encodeURIComponent(id)}`, { method: 'PATCH', token, form: toForm(fields) }),
  deleteGalleryImage: (token, id) => request(`/api/gallery/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
  reorderGallery: (token, ids) => request('/api/gallery/order', { method: 'PUT', token, json: { ids } }),

  driveStatus: (token) => request('/api/drive/status', { token }),
  driveConnect: (token, returnTo) => request('/api/drive/connect', { method: 'POST', token, json: { returnTo } }),
  driveDisconnect: (token) => request('/api/drive/disconnect', { method: 'POST', token }),

  gmailStatus: (token) => request('/api/gmail/status', { token }),
  gmailConnect: (token, returnTo) => request('/api/gmail/connect', { method: 'POST', token, json: { returnTo } }),
  gmailTest: (token) => request('/api/gmail/test', { method: 'POST', token }),
  gmailDisconnect: (token) => request('/api/gmail/disconnect', { method: 'POST', token }),

  // Website text: settings groups and lists (see backend/src/content-schema.js)
  schema: (token) => request('/api/schema', { token }),
  saveSettings: (token, group, values) =>
    request(`/api/settings/${encodeURIComponent(group)}`, { method: 'PUT', token, json: values }),
  resetSettings: (token, group) =>
    request(`/api/settings/${encodeURIComponent(group)}/reset`, { method: 'POST', token }),
  addItem: (token, list, values) =>
    request(`/api/collections/${encodeURIComponent(list)}`, { method: 'POST', token, json: values }),
  updateItem: (token, list, id, values) =>
    request(`/api/collections/${encodeURIComponent(list)}/${encodeURIComponent(id)}`, { method: 'PATCH', token, json: values }),
  deleteItem: (token, list, id) =>
    request(`/api/collections/${encodeURIComponent(list)}/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
  reorderItems: (token, list, ids) =>
    request(`/api/collections/${encodeURIComponent(list)}/order`, { method: 'PUT', token, json: { ids } }),
  resetList: (token, list) =>
    request(`/api/collections/${encodeURIComponent(list)}/reset`, { method: 'POST', token }),
}

/** Where a stored image lives, from its src. */
export function storageOf(src) {
  if (src?.startsWith('/media/')) return 'drive'
  if (src?.startsWith('/photos/')) return 'mongodb'
  if (src?.startsWith('/uploads/')) return 'server'
  return 'link'
}
