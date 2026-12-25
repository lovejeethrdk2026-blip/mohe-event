import { createHash, timingSafeEqual } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { HttpError } from './errors.js'

const sha256 = (value) => createHash('sha256').update(String(value)).digest()

// Changing ADMIN_PASSWORD signs out every existing session.
const passwordVersion = () => sha256(config.adminPassword).toString('hex').slice(0, 16)

export function checkPassword(candidate) {
  return timingSafeEqual(sha256(candidate), sha256(config.adminPassword))
}

export function issueToken() {
  return jwt.sign({ role: 'admin', pwv: passwordVersion() }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: config.tokenTtl,
  })
}

export function requireAdmin(req, res, next) {
  const header = req.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return next(new HttpError(401, 'Sign in to continue.'))
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] })
    if (payload.role !== 'admin' || payload.pwv !== passwordVersion()) throw new Error('stale')
    next()
  } catch {
    next(new HttpError(401, 'Your session has expired. Sign in again.'))
  }
}

// Failed-login limiter: 10 wrong passwords per IP per 15 minutes.
const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES = 10
const failures = new Map()

export function loginLimiter(req, res, next) {
  const now = Date.now()
  for (const [ip, rec] of failures) if (rec.resetAt <= now) failures.delete(ip)
  const rec = failures.get(req.ip)
  if (rec && rec.count >= MAX_FAILURES) {
    const minutes = Math.ceil((rec.resetAt - now) / 60000)
    res.set('Retry-After', String(Math.ceil((rec.resetAt - now) / 1000)))
    return next(new HttpError(429, `Too many wrong attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`))
  }
  next()
}

export function recordFailedLogin(ip) {
  const now = Date.now()
  const rec = failures.get(ip)
  if (!rec || rec.resetAt <= now) failures.set(ip, { count: 1, resetAt: now + WINDOW_MS })
  else rec.count++
}

export function clearFailedLogins(ip) {
  failures.delete(ip)
}
