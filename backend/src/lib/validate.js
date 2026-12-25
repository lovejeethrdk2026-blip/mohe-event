import { HttpError } from './errors.js'

/** Optional absolute http(s) image URL. Returns undefined when blank. */
export function parseImageUrl(value) {
  if (value === undefined || value === null) return undefined
  const text = String(value).trim()
  if (!text) return undefined
  if (text.length > 2048) throw new HttpError(400, 'Image URL is too long.')
  let url
  try {
    url = new URL(text)
  } catch {
    throw new HttpError(400, 'Image URL is not a valid web address.')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new HttpError(400, 'Image URL must start with http:// or https://')
  }
  return url.toString()
}

/** Optional alt text. Returns undefined when the field was not sent. */
export function parseAlt(value) {
  if (value === undefined) return undefined
  const text = String(value).replace(/\s+/g, ' ').trim()
  if (text.length > 300) throw new HttpError(400, 'Description must be 300 characters or fewer.')
  return text
}

/** Optional boolean that may arrive as a form string. */
export function parseBool(value) {
  if (value === undefined) return undefined
  if (typeof value === 'boolean') return value
  return ['true', '1', 'on', 'yes'].includes(String(value).toLowerCase())
}

/** "royal_mandap-01.jpg" -> "Royal mandap 01" */
export function altFromFilename(name) {
  const base = String(name || '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!base || /^(img|dsc|photo|image)?\s?\d+$/i.test(base)) return ''
  return (base.charAt(0).toUpperCase() + base.slice(1)).slice(0, 300)
}

const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]+$/
const PHONE = /^\+?[\d\s().-]{4,30}$/

/** Accepts a Google Maps embed URL, or the whole <iframe ...> code Google gives you. */
function parseMapEmbed(value, label) {
  let text = String(value ?? '').trim()
  if (!text) return ''
  if (/<iframe/i.test(text)) {
    const m = text.match(/\ssrc\s*=\s*["']([^"']+)["']/i)
    if (!m) throw new HttpError(400, `${label}: could not find the map link in the pasted code.`)
    text = m[1].replace(/&amp;/g, '&')
  }
  let url
  try {
    url = new URL(text)
  } catch {
    throw new HttpError(400, `${label}: paste the embed code from Google Maps (Share → Embed a map).`)
  }
  const isGoogle = /(^|\.)google\.[a-z.]{2,6}$/i.test(url.hostname)
  if (url.protocol !== 'https:' || !isGoogle || !url.pathname.startsWith('/maps')) {
    throw new HttpError(400, `${label}: only Google Maps embed links are allowed.`)
  }
  return url.toString()
}

function cleanField(f, raw) {
  const label = f.label
  switch (f.type) {
    case 'text':
    case 'textarea': {
      let v = String(raw ?? '')
      v =
        f.type === 'text'
          ? v.replace(/\s+/g, ' ').trim()
          : v.replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
      if (f.max && v.length > f.max) throw new HttpError(400, `${label} must be ${f.max} characters or fewer.`)
      return v
    }
    case 'email': {
      const v = String(raw ?? '').trim()
      if (v && (!EMAIL.test(v) || v.length > (f.max || 254))) throw new HttpError(400, `${label} is not a valid email address.`)
      return v
    }
    case 'tel': {
      const v = String(raw ?? '').replace(/\s+/g, ' ').trim()
      if (v && !PHONE.test(v)) throw new HttpError(400, `${label} may only contain digits, spaces, +, -, ( and ).`)
      return v
    }
    case 'url': {
      const v = String(raw ?? '').trim()
      if (!v) return ''
      if (v.length > (f.max || 2048)) throw new HttpError(400, `${label} is too long.`)
      let u
      try {
        u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`)
      } catch {
        throw new HttpError(400, `${label} is not a valid web address.`)
      }
      if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new HttpError(400, `${label} must be a web address (https://…).`)
      return u.toString()
    }
    case 'mapEmbed':
      return parseMapEmbed(raw, label)
    case 'number':
    case 'rating': {
      const n = typeof raw === 'number' ? raw : Number(String(raw ?? '').trim())
      if (String(raw ?? '').trim() === '' || !Number.isFinite(n) || !Number.isInteger(n)) {
        throw new HttpError(400, `${label} must be a whole number.`)
      }
      if ((f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) {
        throw new HttpError(400, `${label} must be between ${f.min} and ${f.max}.`)
      }
      return n
    }
    case 'select': {
      const v = String(raw ?? '')
      if (!f.options.some((o) => o.value === v)) throw new HttpError(400, `${label}: choose one of the listed options.`)
      return v
    }
    default:
      throw new Error(`Unknown field type ${f.type}`)
  }
}

function emptyValue(f) {
  if (f.type === 'number' || f.type === 'rating') return f.max !== undefined && f.type === 'rating' ? f.max : (f.min ?? 0)
  if (f.type === 'select') return f.options[0].value
  return ''
}

/**
 * Validate input against a schema's fields. Unknown keys are ignored.
 * partial: only fields present in input are returned (for updates).
 */
export function validateFields(fields, input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new HttpError(400, 'Expected an object of fields.')
  const out = {}
  for (const [key, f] of Object.entries(fields)) {
    const present = Object.hasOwn(input, key)
    if (!present) {
      if (partial) continue
      if (f.required && f.type !== 'select' && f.type !== 'rating') throw new HttpError(400, `${f.label} is required.`)
      out[key] = emptyValue(f)
      continue
    }
    const value = cleanField(f, input[key])
    if (f.required && value === '') throw new HttpError(400, `${f.label} is required.`)
    out[key] = value
  }
  return out
}
