// Google Drive storage for uploaded images.
//
// The admin connects a Google account once (OAuth, "drive.file" permission:
// the app can only see files it created). The long-lived refresh token is
// stored encrypted (AES-256-GCM) in db.json; access tokens live in memory.
// Images are uploaded into one app-owned folder and served to visitors
// through this server (/media/...), with a local disk cache.
import { promises as fs, createWriteStream, mkdirSync } from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { config, driveSetup } from '../config.js'
import { read, mutate } from './db.js'
import { HttpError } from './errors.js'

const SCOPE = 'https://www.googleapis.com/auth/drive.file'
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke'
const API = 'https://www.googleapis.com/drive/v3'
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3'
const FOLDER_MIME = 'application/vnd.google-apps.folder'
const DEFAULT_FOLDER_NAME = 'mohe-events'

export const MEDIA_PREFIX = '/media/'
export const MEDIA_NAME = /^[A-Za-z0-9_-]{10,200}\.(jpg|png|webp|avif|gif|mp4|webm)$/
export const CACHE_DIR = path.join(config.dataDir, 'media-cache')
mkdirSync(CACHE_DIR, { recursive: true })

const NOT_CONNECTED = 'Google Drive is not connected. Connect it in the admin Storage tab.'
const EXPIRED = 'The Google Drive connection has expired. Reconnect it in the admin Storage tab.'

// ---------- encryption of the saved refresh token ----------

const encKey = () => Buffer.from(config.google.encryptionKey, 'hex')

function encrypt(text) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encKey(), iv)
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return { iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') }
}

function decrypt(box) {
  const decipher = createDecipheriv('aes-256-gcm', encKey(), Buffer.from(box.iv, 'base64'))
  decipher.setAuthTag(Buffer.from(box.tag, 'base64'))
  return Buffer.concat([decipher.update(Buffer.from(box.data, 'base64')), decipher.final()]).toString('utf8')
}

// ---------- OAuth ----------

async function tokenRequest(params) {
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

async function revoke(token) {
  if (!token) return
  await fetch(REVOKE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token }),
  }).catch((err) => console.warn(`Could not revoke Google token: ${err.message}`))
}

let access = null // { token, expiresAt }
let refreshing = null
let lastConnectError = null

async function setProblem(message) {
  await mutate((db) => {
    if (db.drive) db.drive.problem = message
  })
}

async function refreshAccessToken() {
  const db = await read()
  if (!db.drive?.token) throw new HttpError(503, NOT_CONNECTED)
  let refreshToken
  try {
    refreshToken = decrypt(db.drive.token)
  } catch {
    await setProblem(
      'The saved Google sign-in could not be decrypted (was GOOGLE_TOKEN_ENCRYPTION_KEY changed?). Reconnect Google Drive.',
    )
    throw new HttpError(503, EXPIRED)
  }
  try {
    const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: refreshToken })
    access = { token: t.access_token, expiresAt: Date.now() + (Number(t.expires_in) || 3600) * 1000 }
    if (db.drive.problem) await setProblem(null)
    return access.token
  } catch (err) {
    if (err.code === 'invalid_grant') {
      await setProblem('Google ended the connection (access expired or was removed). Reconnect Google Drive.')
      throw new HttpError(503, EXPIRED)
    }
    throw new HttpError(502, `Could not reach Google: ${err.message}`)
  }
}

async function accessToken() {
  if (access && Date.now() < access.expiresAt - 60_000) return access.token
  refreshing ??= refreshAccessToken().finally(() => {
    refreshing = null
  })
  return refreshing
}

/** fetch() against Google with a bearer token; retries once with a fresh token on 401. */
async function googleFetch(url, init = {}, { token } = {}) {
  const send = async (bearer) =>
    fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${bearer}` } })
  let res = await send(token || (await accessToken()))
  if (res.status === 401 && !token) {
    access = null
    res = await send(await accessToken())
  }
  return res
}

async function googleError(res) {
  const data = await res.json().catch(() => ({}))
  const message = data?.error?.message || `request failed (${res.status})`
  return new HttpError(res.status === 404 ? 404 : 502, `Google Drive: ${message}`)
}

async function googleJson(url, init, opts) {
  const res = await googleFetch(url, init, opts)
  if (!res.ok) throw await googleError(res)
  return res.json()
}

// ---------- connect / disconnect ----------

const pendingStates = new Map() // state -> { returnTo, expiresAt }

function safeReturnTo(value) {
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

export function createAuthUrl(returnTo) {
  if (!driveSetup.enabled) throw new HttpError(400, 'Google Drive is not set up on the server.')
  const now = Date.now()
  for (const [s, p] of pendingStates) if (p.expiresAt < now) pendingStates.delete(s)

  const state = randomBytes(24).toString('base64url')
  pendingStates.set(state, { returnTo: safeReturnTo(returnTo), expiresAt: now + 10 * 60 * 1000 })

  const url = new URL(AUTH_URL)
  url.search = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  }).toString()
  return url.toString()
}

async function resolveFolder(token, previousId) {
  const wanted = config.google.folderId || previousId
  if (wanted) {
    const res = await googleFetch(
      `${API}/files/${encodeURIComponent(wanted)}?fields=id,name,mimeType,trashed&supportsAllDrives=true`,
      {},
      { token },
    )
    if (res.ok) {
      const f = await res.json()
      if (f.mimeType === FOLDER_MIME && !f.trashed) return { id: f.id, name: f.name }
    }
    if (config.google.folderId) {
      const err = new Error(
        `The folder in GOOGLE_DRIVE_FOLDER_ID can't be used. This app may only use folders it created itself ` +
          `(drive.file permission). Leave GOOGLE_DRIVE_FOLDER_ID empty and the app will create its own folder.`,
      )
      err.code = 'folder'
      throw err
    }
  }
  const f = await googleJson(
    `${API}/files?fields=id,name&supportsAllDrives=true`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: DEFAULT_FOLDER_NAME, mimeType: FOLDER_MIME }) },
    { token },
  )
  return { id: f.id, name: f.name }
}

const EXPIRED_HTML = `<!doctype html><meta charset="utf-8"><title>Link expired</title>
<body style="font-family:system-ui,sans-serif;background:#0a0a0a;color:#fbf8f2;display:grid;place-items:center;min-height:100vh;margin:0">
<div style="max-width:28rem;padding:2rem;border:1px solid #d4af3755;text-align:center">
<h1 style="font-weight:500;color:#d4af37">Link expired</h1>
<p>This Google sign-in link has expired or was already used. Go back to the admin app and click <b>Connect Google Drive</b> again.</p>
</div></body>`

/** Handle Google's redirect back. Returns { url } to redirect to, or { html } to show. */
export async function handleCallback(query) {
  const state = typeof query.state === 'string' ? query.state : ''
  const pending = pendingStates.get(state)
  pendingStates.delete(state)
  if (!pending || pending.expiresAt < Date.now()) return { html: EXPIRED_HTML }

  const back = (result) => {
    const u = new URL(pending.returnTo)
    u.searchParams.set('drive', result)
    u.hash = 'storage'
    return { url: u.toString() }
  }

  if (query.error) {
    lastConnectError = query.error === 'access_denied' ? null : `Google returned: ${query.error}`
    return back(query.error === 'access_denied' ? 'denied' : 'failed')
  }
  if (typeof query.code !== 'string' || !query.code) return back('failed')

  let tokens
  try {
    tokens = await tokenRequest({
      grant_type: 'authorization_code',
      code: query.code,
      redirect_uri: config.google.redirectUri,
    })
    const scopes = String(tokens.scope || '').split(/\s+/)
    if (!scopes.includes(SCOPE)) {
      await revoke(tokens.access_token)
      lastConnectError = 'Google Drive permission was not granted.'
      return back('scope')
    }
    if (!tokens.refresh_token) {
      lastConnectError = 'Google did not return a long-term sign-in. Remove the app at myaccount.google.com/permissions and connect again.'
      return back('failed')
    }

    const token = tokens.access_token
    const about = await googleJson(`${API}/about?fields=user(emailAddress,displayName)`, {}, { token })
    const email = about.user?.emailAddress || null

    const db = await read()
    if (db.drive?.email && email !== db.drive.email && countSources(db).drive > 0) {
      await revoke(tokens.refresh_token)
      lastConnectError = `Your photos are stored in the Google Drive of ${db.drive.email}. Connect with that account, or delete those photos first.`
      return back('wrong_account')
    }

    const folder = await resolveFolder(token, db.drive?.email === email ? db.drive?.folderId : null)
    await mutate((db) => {
      db.drive = {
        email,
        name: about.user?.displayName || null,
        folderId: folder.id,
        folderName: folder.name,
        token: encrypt(tokens.refresh_token),
        connectedAt: new Date().toISOString(),
        problem: null,
      }
    })
    access = { token, expiresAt: Date.now() + (Number(tokens.expires_in) || 3600) * 1000 }
    lastConnectError = null
    return back('connected')
  } catch (err) {
    console.error('Google Drive connect failed:', err.message)
    lastConnectError = err.message
    if (tokens?.refresh_token) await revoke(tokens.refresh_token)
    return back(err.code === 'folder' ? 'folder' : 'failed')
  }
}

export async function disconnectDrive() {
  const db = await read()
  if (db.drive?.token) {
    try {
      await revoke(decrypt(db.drive.token))
    } catch {
      /* undecryptable token: nothing to revoke */
    }
  }
  await mutate((db) => {
    if (db.drive) {
      db.drive.token = null
      db.drive.problem = null
    }
  })
  access = null
}

// ---------- status ----------

export function countSources(db) {
  const srcs = [...Object.values(db.siteImages).flatMap((s) => [s.src, s.video]), ...db.gallery.map((g) => g.src)]
  const stored = ['/uploads/', MEDIA_PREFIX, '/photos/']
  return {
    drive: srcs.filter((s) => s?.startsWith(MEDIA_PREFIX)).length,
    mongodb: srcs.filter((s) => s?.startsWith('/photos/')).length,
    server: srcs.filter((s) => s?.startsWith('/uploads/')).length,
    linked: srcs.filter((s) => s && !stored.some((p) => s.startsWith(p))).length,
  }
}

export async function driveStatus() {
  const db = await read()
  const d = db.drive
  return {
    configured: driveSetup.enabled,
    missing: driveSetup.missing,
    invalid: driveSetup.invalid,
    redirectUri: config.google.redirectUri || null,
    connected: Boolean(d?.token),
    email: d?.email ?? null,
    folderName: d?.folderName ?? null,
    folderUrl: d?.folderId ? `https://drive.google.com/drive/folders/${d.folderId}` : null,
    connectedAt: d?.connectedAt ?? null,
    problem: d?.token ? (d.problem ?? null) : null,
    lastError: lastConnectError,
    counts: countSources(db),
  }
}

export async function isDriveActive() {
  if (!driveSetup.enabled) return false
  const db = await read()
  return Boolean(db.drive?.token)
}

// ---------- files ----------

/** Upload a multer file to the app's Drive folder. Returns the Drive file id. */
export async function uploadToDrive(file) {
  const db = await read()
  if (!db.drive?.token) throw new HttpError(503, NOT_CONNECTED)
  const name = `${Date.now()}-${String(file.originalname || 'image').replace(/[^\w.\- ]+/g, '_').slice(-120)}`
  const metadata = { name, mimeType: file.mimetype, ...(db.drive.folderId ? { parents: [db.drive.folderId] } : {}) }
  const body = await fs.readFile(file.path)

  // Resumable upload: one request to start, one to send the bytes. Works for any size.
  const start = await googleFetch(`${UPLOAD_API}/files?uploadType=resumable&supportsAllDrives=true`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': file.mimetype,
      'X-Upload-Content-Length': String(body.length),
    },
    body: JSON.stringify(metadata),
  })
  if (!start.ok) throw await googleError(start)
  const session = start.headers.get('location')
  if (!session) throw new HttpError(502, 'Google Drive did not start the upload.')

  const done = await googleFetch(session, { method: 'PUT', headers: { 'Content-Type': file.mimetype }, body })
  if (!done.ok) throw await googleError(done)
  const created = await done.json()
  if (!created.id) throw new HttpError(502, 'Google Drive did not return the uploaded file.')
  return created.id
}

/** Move a Drive file to the bin (recoverable for 30 days). */
export async function trashDriveFile(id) {
  const res = await googleFetch(`${API}/files/${encodeURIComponent(id)}?fields=id&supportsAllDrives=true`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ trashed: true }),
  })
  if (!res.ok && res.status !== 404) throw await googleError(res)
}

const downloads = new Map()

/** Make sure /media/<name> is in the disk cache, downloading it from Drive if needed. */
export function ensureCached(name) {
  const dest = path.join(CACHE_DIR, name)
  if (!downloads.has(name)) {
    const job = fs
      .access(dest)
      .catch(async () => {
        const id = name.replace(/\.[a-z]+$/, '')
        const res = await googleFetch(`${API}/files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true`)
        if (!res.ok) throw await googleError(res)
        const tmp = `${dest}.${randomBytes(4).toString('hex')}.tmp`
        try {
          await pipeline(Readable.fromWeb(res.body), createWriteStream(tmp))
          await fs.rename(tmp, dest)
        } catch (err) {
          await fs.rm(tmp, { force: true })
          throw err
        }
      })
      .finally(() => downloads.delete(name))
    downloads.set(name, job)
  }
  return downloads.get(name)
}
