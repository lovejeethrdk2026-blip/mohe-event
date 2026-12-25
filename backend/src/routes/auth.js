import { Router } from 'express'
import {
  checkPassword,
  issueToken,
  requireAdmin,
  loginLimiter,
  recordFailedLogin,
  clearFailedLogins,
} from '../lib/auth.js'
import { HttpError } from '../lib/errors.js'

const router = Router()

router.post('/login', loginLimiter, (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  if (!password || !checkPassword(password)) {
    recordFailedLogin(req.ip)
    throw new HttpError(401, 'Incorrect password.')
  }
  clearFailedLogins(req.ip)
  res.json({ token: issueToken() })
})

router.get('/me', requireAdmin, (req, res) => {
  res.json({ ok: true })
})

export default router
