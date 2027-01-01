// Sends email through Resend's HTTP API (https://resend.com). HTTP rather than
// SMTP, because some hosts (Render's free plan) block the SMTP ports.
import { config } from '../config.js'

/** Whether email can be sent at all. */
export const mailEnabled = Boolean(config.mail.apiKey && config.mail.to.length)

/** Send a plain-text email to the addresses in MAIL_TO. Throws when it was not accepted. */
export async function sendMail({ subject, text }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.mail.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: config.mail.from, to: config.mail.to, subject, text }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) {
    const detail = await res.json().catch(() => null)
    throw new Error(`Resend refused the email (${res.status}): ${detail?.message || 'no details given'}`)
  }
}
