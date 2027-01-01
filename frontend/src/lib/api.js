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

// Photos that can be fetched at a smaller width (?w=…): Unsplash, and photos uploaded
// in the admin app (the backend makes the copies; it accepts the widths used on the site:
// 480, 800, 960, 1200, 1280, 1600, 2000 — see backend/src/lib/photo-sizes.js).
const UNSPLASH = /^https:\/\/images\.unsplash\.com\//
const OWN_PHOTO = /^\/(photos|media|uploads)\/[^/?#]+$/

function isResizable(src) {
  if (!src) return false
  if (UNSPLASH.test(src)) return true
  // Only photos on our own backend (after resolveSrc), never other sites' addresses.
  const path = API_BASE && src.startsWith(`${API_BASE}/`) ? src.slice(API_BASE.length) : src
  return OWN_PHOTO.test(path)
}

/** The photo at a given width, when it can be resized; otherwise the photo as it is. */
export function photoAtWidth(src, width) {
  if (!isResizable(src)) return src
  try {
    const url = new URL(src, window.location.href)
    url.searchParams.set('w', String(width))
    // Keep same-site addresses short ("/photos/x.webp?w=480").
    return /^https?:\/\//i.test(src) ? url.toString() : url.pathname + url.search
  } catch {
    return src
  }
}

/** srcset with smaller copies, so phones and small screens download less. Undefined when the host can't resize. */
export function photoSrcSet(src, widths = [480, 800, 1200, 1600, 2000]) {
  if (!isResizable(src)) return undefined
  return widths.map((w) => `${photoAtWidth(src, w)} ${w}w`).join(', ')
}

export const api = {
  /** Site images + gallery managed in the admin app. */
  async content({ signal } = {}) {
    const res = await fetch(`${API_BASE}/api/content`, { signal })
    if (!res.ok) throw new Error(`Content request failed (${res.status})`)
    return res.json()
  },

  /** Pass an enquiry on by email. Throws when the backend could not send it. */
  async sendEnquiry(values) {
    const res = await fetch(`${API_BASE}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
      keepalive: true, // finish sending even if the visitor moves on to WhatsApp
    })
    if (!res.ok) throw new Error(`Enquiry request failed (${res.status})`)
  },
}
