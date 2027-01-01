// What the Google Drive and Gmail connections share: the OAuth client
// (GOOGLE_* settings), the token endpoint and encryption of saved sign-ins.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { config } from '../config.js'
import { HttpError } from './errors.js'

export const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'

// ---------- encryption of the saved refresh token ----------

const encKey = () => Buffer.from(config.google.encryptionKey, 'hex')

export function encrypt(text) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encKey(), iv)
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return { iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') }
}

export function decrypt(box) {
  const decipher = createDecipheriv('aes-256-gcm', encKey(), Buffer.from(box.iv, 'base64'))
  decipher.setAuthTag(Buffer.from(box.tag, 'base64'))
  return Buffer.concat([decipher.update(Buffer.from(box.data, 'base64')), decipher.final()]).toString('utf8')
}

// ---------- OAuth ----------

export async function tokenRequest(params) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: config.google.clientId,
      client_secret: config.google.clientSecret,
      ...params,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error_description || data.error || `Google token request failed (${res.status}).`)
    err.code = data.error
    throw err
  }
  return data
}

/** The admin app address to go back to after sign-in; only known addresses are allowed. */
export function safeReturnTo(value) {
  let u
  try {
    u = new URL(String(value || ''))
  } catch {
    throw new HttpError(400, 'Invalid admin address.')
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new HttpError(400, 'Invalid admin address.')
  const allowed = new Set([...config.corsOrigins, new URL(config.google.redirectUri).origin])
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)
  if (!local && !allowed.has(u.origin)) {
    throw new HttpError(400, `The admin address ${u.origin} is not allowed. Add it to CORS_ORIGIN on the backend.`)
  }
  return u.origin + u.pathname
}

export const EXPIRED_HTML = `<!doctype html><meta charset="utf-8"><title>Link expired</title>
<body style="font-family:system-ui,sans-serif;background:#0a0a0a;color:#fbf8f2;display:grid;place-items:center;min-height:100vh;margin:0">
<div style="max-width:28rem;padding:2rem;border:1px solid #d4af3755;text-align:center">
<h1 style="font-weight:500;color:#d4af37">Link expired</h1>
<p>This Google sign-in link has expired or was already used. Go back to the admin app and connect again.</p>
</div></body>`
