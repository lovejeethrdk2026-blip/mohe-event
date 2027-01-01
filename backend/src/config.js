import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)))

const fromRoot = (value, fallback) => path.resolve(ROOT, value || fallback)

export const config = {
  port: Number(process.env.PORT) || 3030,
  adminPassword: process.env.ADMIN_PASSWORD || '',
  jwtSecret: process.env.JWT_SECRET || '',
  tokenTtl: process.env.TOKEN_TTL || '7d',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  dataDir: fromRoot(process.env.DATA_DIR, 'data'),
  uploadDir: fromRoot(process.env.UPLOAD_DIR, 'uploads'),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 10,
  maxVideoMb: Number(process.env.MAX_VIDEO_MB) || 50,
  frontendDist: process.env.FRONTEND_DIST ? fromRoot(process.env.FRONTEND_DIST) : null,
  adminDist: process.env.ADMIN_DIST ? fromRoot(process.env.ADMIN_DIST) : null,
  trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY : false,
  // MongoDB: when set, all site content is kept there instead of data/db.json.
  // (MONGODBURI and MONGO_URI are accepted as other spellings of MONGODB_URI.)
  mongoUri: (process.env.MONGODB_URI || process.env.MONGODBURI || process.env.MONGO_URI || '').trim(),
  mongoDb: (process.env.MONGODB_DB || '').trim(),
  mongoCacheMs: Math.max(0, Number(process.env.MONGODB_CACHE_MS ?? 2000) || 0),
  // Static website hosting: ask for a rebuild after content changes (see lib/site-rebuild.js).
  siteRebuildHook: (process.env.SITE_REBUILD_HOOK || '').trim(),
  siteRebuildDelayMs: Math.max(10, Number(process.env.SITE_REBUILD_DELAY_SECONDS ?? 120) || 120) * 1000,
  // Email notifications for website enquiries (see lib/mailer.js).
  mail: {
    apiKey: (process.env.RESEND_API_KEY || '').trim(),
    to: (process.env.MAIL_TO || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    from: (process.env.MAIL_FROM || '').trim() || 'Mohe Events Website <onboarding@resend.dev>',
  },
  google: {
    clientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
    clientSecret: (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
    redirectUri: (process.env.GOOGLE_REDIRECT_URI || '').trim(),
    folderId: (process.env.GOOGLE_DRIVE_FOLDER_ID || '').trim(),
    encryptionKey: (process.env.GOOGLE_TOKEN_ENCRYPTION_KEY || '').trim(),
  },
}

export const DRIVE_CALLBACK_PATH = '/api/drive/callback'

/** Whether Google Drive storage can be used, and what is missing if not. Names only, never values. */
export const driveSetup = (() => {
  const g = config.google
  const required = {
    GOOGLE_CLIENT_ID: g.clientId,
    GOOGLE_CLIENT_SECRET: g.clientSecret,
    GOOGLE_REDIRECT_URI: g.redirectUri,
    GOOGLE_TOKEN_ENCRYPTION_KEY: g.encryptionKey,
  }
  const missing = Object.entries(required)
    .filter(([, v]) => !v)
    .map(([k]) => k)
  const invalid = []
  if (g.encryptionKey && !/^[0-9a-f]{64}$/i.test(g.encryptionKey)) {
    invalid.push('GOOGLE_TOKEN_ENCRYPTION_KEY must be exactly 64 hex characters (32 bytes).')
  }
  if (g.redirectUri) {
    try {
      const u = new URL(g.redirectUri)
      if (u.pathname !== DRIVE_CALLBACK_PATH) {
        invalid.push(`GOOGLE_REDIRECT_URI must end in ${DRIVE_CALLBACK_PATH} (this backend's callback route).`)
      }
    } catch {
      invalid.push('GOOGLE_REDIRECT_URI is not a valid URL.')
    }
  }
  const anySet = Object.values(required).some(Boolean)
  return { enabled: !missing.length && !invalid.length, anySet, missing, invalid }
})()

export function assertConfig() {
  const problems = []
  if (config.adminPassword.length < 8) {
    problems.push('ADMIN_PASSWORD must be set and be at least 8 characters long.')
  }
  if (config.jwtSecret.length < 32) {
    problems.push('JWT_SECRET must be set and be at least 32 characters long.')
  }
  if (config.mongoUri && !/^mongodb(\+srv)?:\/\//i.test(config.mongoUri)) {
    problems.push('MONGODB_URI must start with mongodb:// or mongodb+srv:// (copy it from MongoDB Atlas → Connect → Drivers).')
  }
  if (config.siteRebuildHook && !/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/])/i.test(config.siteRebuildHook)) {
    problems.push('SITE_REBUILD_HOOK must be an https:// address (copy it from Netlify → Site configuration → Build hooks).')
  }
  if (problems.length) {
    console.error('\nBackend configuration is incomplete:')
    for (const p of problems) console.error(`  - ${p}`)
    console.error('\nRun "npm run setup" to generate a .env file, or copy .env.example to .env and fill it in.\n')
    process.exit(1)
  }
  if (Boolean(config.mail.apiKey) !== Boolean(config.mail.to.length)) {
    console.warn(`\nEnquiry emails are off: ${config.mail.apiKey ? 'MAIL_TO' : 'RESEND_API_KEY'} is not set.\n`)
  }
  if (driveSetup.anySet && !driveSetup.enabled) {
    console.warn('\nGoogle Drive storage is turned off because its settings are incomplete:')
    for (const name of driveSetup.missing) console.warn(`  - ${name} is not set.`)
    for (const msg of driveSetup.invalid) console.warn(`  - ${msg}`)
    console.warn('Uploads will be stored on this server instead.\n')
  }
  if (driveSetup.enabled) {
    const callbackPort = Number(new URL(config.google.redirectUri).port) || null
    const host = new URL(config.google.redirectUri).hostname
    if (['localhost', '127.0.0.1'].includes(host) && callbackPort && callbackPort !== config.port) {
      console.warn(
        `\nGOOGLE_REDIRECT_URI uses port ${callbackPort} but the API runs on port ${config.port}. ` +
          'Google sign-in will not come back to this server. Set PORT to match.\n',
      )
    }
  }
}
