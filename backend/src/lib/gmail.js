// Sends enquiry emails through the Gmail API.
//
// The admin connects a Gmail account once (OAuth, "gmail.send" permission: the
// app can send mail but cannot read any). The refresh token is stored encrypted
// with the site data. Google returns to the same address as for Google Drive
// (GOOGLE_REDIRECT_URI); the "gmail." prefix on `state` tells the two apart.
import { randomBytes } from 'node:crypto'
import { config, driveSetup } from '../config.js'
import { read, mutate } from './db.js'
import { HttpError } from './errors.js'
import { AUTH_URL, EXPIRED_HTML, decrypt, encrypt, safeReturnTo, tokenRequest } from './google.js'

const SCOPE = 'https://www.googleapis.com/auth/gmail.send'
const SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send'
const SENDER_NAME = 'Mohe Events Website'
const STATE_PREFIX = 'gmail.'
const RECONNECT = 'The Gmail connection has expired. Reconnect it in the admin Email tab.'

let access = null // { token, expiresAt }
let lastConnectError = null

// ---------- connect / disconnect ----------

const pendingStates = new Map() // state -> { returnTo, expiresAt }

export const isGmailState = (state) => typeof state === 'string' && state.startsWith(STATE_PREFIX)

export function createGmailAuthUrl(returnTo) {
  if (!driveSetup.enabled) throw new HttpError(400, 'Google sign-in is not set up on the server.')
  const now = Date.now()
  for (const [s, p] of pendingStates) if (p.expiresAt < now) pendingStates.delete(s)

  const state = STATE_PREFIX + randomBytes(24).toString('base64url')
  pendingStates.set(state, { returnTo: safeReturnTo(returnTo), expiresAt: now + 10 * 60 * 1000 })

  const url = new URL(AUTH_URL)
  url.search = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: 'code',
    scope: `openid email ${SCOPE}`,
    access_type: 'offline',
    prompt: 'consent',
    state,
  }).toString()
  return url.toString()
}

/** The account's address, from the ID token (it comes straight from Google, so it needs no signature check). */
function emailFromIdToken(idToken) {
  const claims = JSON.parse(Buffer.from(String(idToken).split('.')[1] || '', 'base64url').toString('utf8'))
  if (!claims.email) throw new Error('Google did not say which account was used.')
  return claims.email
}

/** Handle Google's redirect back. Returns { url } to redirect to, or { html } to show. */
export async function handleGmailCallback(query) {
  const pending = pendingStates.get(query.state)
  pendingStates.delete(query.state)
  if (!pending || pending.expiresAt < Date.now()) return { html: EXPIRED_HTML }

  const back = (result, error = null) => {
    lastConnectError = error
    const u = new URL(pending.returnTo)
    u.searchParams.set('gmail', result)
    u.hash = 'email'
    return { url: u.toString() }
  }

  if (query.error === 'access_denied') return back('denied')
  if (query.error) return back('failed', `Google returned: ${query.error}`)
  if (typeof query.code !== 'string' || !query.code) return back('failed', 'Google did not return a sign-in code.')

  try {
    const tokens = await tokenRequest({
      grant_type: 'authorization_code',
      code: query.code,
      redirect_uri: config.google.redirectUri,
    })
    if (!String(tokens.scope || '').split(/\s+/).includes(SCOPE)) {
      return back('scope', 'Permission to send email was not granted.')
    }
    if (!tokens.refresh_token) return back('failed', 'Google did not return a long-term sign-in. Connect again.')
    const email = emailFromIdToken(tokens.id_token)
    await mutate((db) => {
      db.gmail = { email, token: encrypt(tokens.refresh_token), connectedAt: new Date().toISOString(), problem: null }
    })
    access = { token: tokens.access_token, expiresAt: Date.now() + (Number(tokens.expires_in) || 3600) * 1000 }
    return back('connected')
  } catch (err) {
    console.error('Gmail connect failed:', err.message)
    return back('failed', err.message)
  }
}

/**
 * Forget the saved sign-in. It is not revoked at Google: that would also end the
 * Google Drive connection, and any other app using the same OAuth client.
 */
export async function disconnectGmail() {
  await mutate((db) => {
    db.gmail = null
  })
  access = null
}

// ---------- status ----------

export async function isGmailConnected() {
  return driveSetup.enabled && Boolean((await read()).gmail?.token)
}

export async function gmailStatus() {
  const { gmail } = await read()
  return {
    configured: driveSetup.enabled,
    missing: driveSetup.missing,
    invalid: driveSetup.invalid,
    connected: Boolean(gmail?.token),
    email: gmail?.email ?? null,
    sendsTo: config.mailTo.length ? config.mailTo : gmail?.email ? [gmail.email] : [],
    connectedAt: gmail?.connectedAt ?? null,
    problem: gmail?.problem ?? null,
    lastError: lastConnectError,
  }
}

// ---------- sending ----------

async function setProblem(message) {
  await mutate((db) => {
    if (db.gmail) db.gmail.problem = message
  })
}

async function accessToken(gmail) {
  if (access && Date.now() < access.expiresAt - 60_000) return access.token
  let refreshToken
  try {
    refreshToken = decrypt(gmail.token)
  } catch {
    await setProblem('The saved Google sign-in could not be decrypted (was GOOGLE_TOKEN_ENCRYPTION_KEY changed?). Reconnect Gmail.')
    throw new HttpError(503, RECONNECT)
  }
  try {
    const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: refreshToken })
    access = { token: t.access_token, expiresAt: Date.now() + (Number(t.expires_in) || 3600) * 1000 }
  } catch (err) {
    if (err.code === 'invalid_grant') {
      await setProblem('Google ended the connection (access expired or was removed). Reconnect Gmail.')
      throw new HttpError(503, RECONNECT)
    }
    throw new HttpError(502, `Could not reach Google: ${err.message}`)
  }
  if (gmail.problem) await setProblem(null)
  return access.token
}

/** A header value that may hold any characters (RFC 2047: encoded words of at most 75 characters). */
function encodeHeader(text) {
  const words = []
  let chunk = ''
  for (const char of text) {
    if (Buffer.byteLength(chunk + char) > 45) {
      words.push(chunk)
      chunk = ''
    }
    chunk += char
  }
  words.push(chunk)
  return words.map((w) => `=?UTF-8?B?${Buffer.from(w).toString('base64')}?=`).join('\r\n ')
}

function buildMessage({ from, to, subject, text }) {
  const body = Buffer.from(text.replace(/\r?\n/g, '\r\n')).toString('base64')
  return [
    `From: "${SENDER_NAME}" <${from}>`,
    `To: ${to.join(', ')}`,
    `Subject: ${encodeHeader(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    body.replace(/.{76}/g, '$&\r\n'),
  ].join('\r\n')
}

/** Send a plain-text email to MAIL_TO, or to the connected account itself. Throws when it was not sent. */
export async function sendMail({ subject, text }) {
  const { gmail } = await read()
  if (!driveSetup.enabled || !gmail?.token) {
    throw new HttpError(503, 'Gmail is not connected. Connect it in the admin Email tab.')
  }
  const to = config.mailTo.length ? config.mailTo : [gmail.email]
  const raw = Buffer.from(buildMessage({ from: gmail.email, to, subject, text })).toString('base64url')
  const send = async () =>
    fetch(SEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await accessToken(gmail)}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw }),
      signal: AbortSignal.timeout(20_000),
    })
  let res = await send()
  if (res.status === 401) {
    access = null
    res = await send()
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new HttpError(502, `Gmail: ${data?.error?.message || `request failed (${res.status})`}`)
  }
}
