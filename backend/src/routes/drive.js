import { Router } from 'express'
import { requireAdmin } from '../lib/auth.js'
import { createAuthUrl, disconnectDrive, driveStatus, handleCallback } from '../lib/drive.js'
import { handleGmailCallback, isGmailState } from '../lib/gmail.js'
import { uploadDestination } from '../lib/uploads.js'
import { mongoPhotosEnabled, mongoPhotoUsage } from '../lib/photos-mongo.js'

const router = Router()

/** Drive connection details plus where new uploads go and MongoDB photo usage. */
async function storageStatus() {
  const enabled = mongoPhotosEnabled()
  const usage = enabled ? await mongoPhotoUsage().catch(() => null) : null
  return {
    ...(await driveStatus()),
    destination: await uploadDestination(),
    mongodb: { enabled, files: usage?.files ?? null, bytes: usage?.bytes ?? null },
  }
}

router.get('/status', requireAdmin, async (req, res) => {
  res.json(await storageStatus())
})

// Start connecting: returns the Google sign-in address. Body: { returnTo: <admin app URL> }
router.post('/connect', requireAdmin, (req, res) => {
  res.json({ url: createAuthUrl(req.body?.returnTo) })
})

// Google sends the browser back here after sign-in (GOOGLE_REDIRECT_URI), for Drive and for Gmail.
router.get('/callback', async (req, res) => {
  const result = await (isGmailState(req.query.state) ? handleGmailCallback : handleCallback)(req.query)
  res.set('Cache-Control', 'no-store')
  if (result.html) return res.status(400).type('html').send(result.html)
  res.redirect(303, result.url)
})

router.post('/disconnect', requireAdmin, async (req, res) => {
  await disconnectDrive()
  res.json(await storageStatus())
})

export default router
