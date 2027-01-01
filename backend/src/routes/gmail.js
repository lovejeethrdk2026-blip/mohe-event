import { Router } from 'express'
import { requireAdmin } from '../lib/auth.js'
import { createGmailAuthUrl, disconnectGmail, gmailStatus, sendMail } from '../lib/gmail.js'

const router = Router()
router.use(requireAdmin)

router.get('/status', async (req, res) => {
  res.json(await gmailStatus())
})

// Start connecting: returns the Google sign-in address. Body: { returnTo: <admin app URL> }
// Google comes back to /api/drive/callback, which hands Gmail sign-ins over.
router.post('/connect', (req, res) => {
  res.json({ url: createGmailAuthUrl(req.body?.returnTo) })
})

router.post('/test', async (req, res) => {
  await sendMail({
    subject: 'Test email from your website',
    text: 'Enquiry emails are working. New enquiries from the website will arrive like this one.',
  })
  res.json({ ok: true })
})

router.post('/disconnect', async (req, res) => {
  await disconnectGmail()
  res.json(await gmailStatus())
})

export default router
