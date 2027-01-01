import { Router } from 'express'
import { HttpError } from '../lib/errors.js'
import { isGmailConnected, sendMail } from '../lib/gmail.js'
import { validateFields } from '../lib/validate.js'

const router = Router()

const FIELDS = {
  name: { label: 'Full name', type: 'text', max: 200, required: true },
  // Plain text, so an unusual way of writing a number never loses an enquiry.
  phone: { label: 'Phone number', type: 'text', max: 100, required: true },
  eventType: { label: 'Event type', type: 'text', max: 200, required: true },
  eventDate: { label: 'Event date', type: 'text', max: 50 },
  budget: { label: 'Approximate budget', type: 'text', max: 200 },
  message: { label: 'Message', type: 'textarea', max: 5000 },
}

// This address is open to everyone, so limit how many emails one visitor can cause.
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 5
const recent = new Map() // ip -> times of its enquiries

function limitEnquiries(req, res, next) {
  const since = Date.now() - WINDOW_MS
  for (const [ip, times] of recent) {
    if (times.at(-1) <= since) recent.delete(ip)
  }
  const times = (recent.get(req.ip) || []).filter((t) => t > since)
  if (times.length >= MAX_PER_WINDOW) throw new HttpError(429, 'Too many enquiries. Please try again in a few minutes.')
  recent.set(req.ip, [...times, Date.now()])
  next()
}

// An enquiry from the website's contact form, passed on by email.
router.post('/', limitEnquiries, async (req, res) => {
  const enquiry = validateFields(FIELDS, req.body)
  if (!(await isGmailConnected())) throw new HttpError(503, 'Email is not set up on this server.')
  const lines = Object.entries(FIELDS).flatMap(([key, { label }]) => (enquiry[key] ? [`${label}: ${enquiry[key]}`] : []))
  try {
    await sendMail({
      subject: `New enquiry: ${enquiry.eventType} (${enquiry.name})`,
      text: ['New enquiry from the website.', '', ...lines].join('\n'),
    })
  } catch (err) {
    console.error(`Could not email an enquiry: ${err.message}`)
    throw new HttpError(502, 'The enquiry could not be emailed.')
  }
  res.status(201).json({ ok: true })
})

export default router
