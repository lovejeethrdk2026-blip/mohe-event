import { useCallback, useEffect, useState } from 'react'
import { HiOutlineExclamation, HiOutlineMail } from 'react-icons/hi'
import { api } from '../lib/api.js'
import { useToast } from './Toast.jsx'
import { Button, Spinner } from './ui.jsx'

export default function EmailPanel({ call }) {
  const notify = useToast()
  const [status, setStatus] = useState(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setStatus(await call(api.gmailStatus))
    } catch {
      setFailed(true)
    }
  }, [call])

  useEffect(() => {
    load()
  }, [load])

  const connect = async () => {
    setBusy('connect')
    try {
      const { url } = await call(api.gmailConnect, window.location.origin + window.location.pathname)
      window.location.assign(url)
    } catch {
      setBusy('')
    }
  }

  const sendTest = async () => {
    setBusy('test')
    try {
      await call(api.gmailTest)
      notify(`Test email sent to ${status.sendsTo.join(', ')}.`)
    } catch {
      /* shown */
    } finally {
      setBusy('')
      load() // a failed test can reveal that the connection has ended
    }
  }

  const disconnect = async () => {
    if (!confirm('Disconnect Gmail? New enquiries will no longer be emailed to you.')) return
    setBusy('disconnect')
    try {
      setStatus(await call(api.gmailDisconnect))
      notify('Gmail disconnected.')
    } catch {
      /* shown */
    } finally {
      setBusy('')
    }
  }

  if (failed) {
    return (
      <div className="glass p-8 max-w-lg mx-auto text-center flex flex-col items-center gap-4">
        <p className="text-red-200">Could not load email settings.</p>
        <Button onClick={load}>Try again</Button>
      </div>
    )
  }
  if (!status) {
    return (
      <div className="py-24 flex justify-center text-gold">
        <Spinner className="w-6 h-6" />
      </div>
    )
  }

  const { configured, connected, problem } = status

  return (
    <section className="flex flex-col gap-8 max-w-3xl">
      <div>
        <h1 className="text-3xl text-ivory">Email</h1>
        <p className="text-ivory/55 mt-2 text-sm leading-relaxed">
          With Gmail connected, every enquiry from the website form is emailed to you, even if the visitor does not
          press send in WhatsApp.
        </p>
      </div>

      {!configured ? (
        <div className="border border-gold/15 bg-ink2/60 p-6 flex flex-col gap-3 text-sm">
          <h2 className="text-xl text-ivory">Google sign-in is not set up</h2>
          <p className="text-ivory/60 leading-relaxed">
            Add these settings to the backend&rsquo;s environment and restart it.
          </p>
          <ul className="list-disc pl-5 text-champagne/90 flex flex-col gap-1">
            {status.missing.map((name) => (
              <li key={name}>
                <code>{name}</code> is not set
              </li>
            ))}
            {status.invalid.map((msg) => (
              <li key={msg}>{msg}</li>
            ))}
          </ul>
        </div>
      ) : connected ? (
        <div className="border border-gold/15 bg-ink2/60 p-6 flex flex-col gap-5">
          <h2 className="text-xl text-ivory">Gmail</h2>

          {problem && (
            <div className="flex gap-3 border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-100" role="alert">
              <HiOutlineExclamation className="text-lg shrink-0 text-red-300" aria-hidden />
              <div className="flex flex-col gap-3">
                <p>{problem}</p>
                <Button variant="gold" onClick={connect} busy={busy === 'connect'} className="self-start">
                  Reconnect Gmail
                </Button>
              </div>
            </div>
          )}

          <dl className="grid sm:grid-cols-[10rem_1fr] gap-x-6 gap-y-3 text-sm">
            <dt className="text-ivory/50">Sent from</dt>
            <dd className="text-ivory break-all">{status.email}</dd>
            <dt className="text-ivory/50">Sent to</dt>
            <dd className="text-ivory break-all">{status.sendsTo.join(', ')}</dd>
            <dt className="text-ivory/50">Connected</dt>
            <dd className="text-ivory">{status.connectedAt ? new Date(status.connectedAt).toLocaleString() : '—'}</dd>
          </dl>

          <div className="flex flex-wrap gap-3 pt-1">
            <Button variant="gold" onClick={sendTest} busy={busy === 'test'} disabled={Boolean(busy)}>
              Send test email
            </Button>
            <Button variant="danger" onClick={disconnect} busy={busy === 'disconnect'} disabled={Boolean(busy)}>
              Disconnect
            </Button>
          </div>
        </div>
      ) : (
        <div className="border border-gold/15 bg-ink2/60 p-6 flex flex-col gap-5">
          <h2 className="text-xl text-ivory">Connect Gmail</h2>
          <ul className="text-sm text-ivory/65 leading-relaxed list-disc pl-5 flex flex-col gap-1.5">
            <li>You&rsquo;ll sign in with Google and allow access. Tick the box for sending email if asked.</li>
            <li>The website can only send email. It cannot read your mail.</li>
          </ul>
          {status.lastError && (
            <p className="text-sm text-red-200 border border-red-400/30 px-3 py-2" role="alert">
              Last attempt failed: {status.lastError}
            </p>
          )}
          <Button variant="gold" onClick={connect} busy={busy === 'connect'} className="self-start">
            <HiOutlineMail className="text-base" aria-hidden />
            Connect Gmail
          </Button>
        </div>
      )}

      {configured && (
        <p className="text-xs text-ivory/40 leading-relaxed">
          If your Google Cloud app is still in &ldquo;Testing&rdquo; mode, Google ends this connection after 7 days.
          Publish the app (Google Auth Platform → Audience → Publish app) to keep it connected.
        </p>
      )}
    </section>
  )
}
