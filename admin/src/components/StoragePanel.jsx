import { useCallback, useEffect, useState } from 'react'
import {
  HiOutlineCloud,
  HiOutlineDatabase,
  HiOutlineServer,
  HiOutlineExclamation,
  HiOutlineExternalLink,
  HiOutlineRefresh,
} from 'react-icons/hi'
import { api } from '../lib/api.js'
import { useToast } from './Toast.jsx'
import { Button, Spinner } from './ui.jsx'

export default function StoragePanel({ call }) {
  const notify = useToast()
  const [status, setStatus] = useState(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setStatus(await call(api.driveStatus))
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
      const { url } = await call(api.driveConnect, window.location.origin + window.location.pathname)
      window.location.assign(url)
    } catch {
      setBusy('')
    }
  }

  const disconnect = async () => {
    const onDrive = status.counts.drive
    const warning = onDrive
      ? `\n\n${onDrive} photo${onDrive === 1 ? ' is' : 's are'} stored in Google Drive. They keep showing only while this server still has a cached copy. Reconnect the same account to be safe.`
      : ''
    const fallback = status.mongodb?.enabled ? 'in MongoDB' : 'on the server'
    if (!confirm(`Disconnect Google Drive? New uploads will be saved ${fallback} instead.${warning}`)) return
    setBusy('disconnect')
    try {
      setStatus(await call(api.driveDisconnect))
      notify('Google Drive disconnected.')
    } catch {
      /* shown */
    } finally {
      setBusy('')
    }
  }

  if (failed) {
    return (
      <div className="glass p-8 max-w-lg mx-auto text-center flex flex-col items-center gap-4">
        <p className="text-red-200">Could not load storage settings.</p>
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

  const { configured, connected, problem, counts, destination, mongodb } = status
  const place = PLACES[destination] || PLACES.server
  const PlaceIcon = place.icon

  return (
    <section className="flex flex-col gap-8 max-w-3xl">
      <div>
        <h1 className="text-3xl text-ivory">Storage</h1>
        <p className="text-ivory/55 mt-2 text-sm leading-relaxed">
          Where uploaded photos are kept.{' '}
          {mongodb?.enabled
            ? 'They are saved in your MongoDB database with the rest of the website content, so they are safe even if the website server is moved or rebuilt.'
            : 'With Google Drive connected, every new upload is saved in a folder in your Drive, so photos are safe even if the website server is moved or rebuilt.'}
        </p>
      </div>

      <div className="border border-gold/15 bg-ink2/60 p-6 flex items-center gap-5">
        <span
          className={`w-12 h-12 shrink-0 flex items-center justify-center border text-2xl ${
            destination === 'server' ? 'border-ivory/20 text-ivory/60' : 'border-gold/60 text-gold'
          }`}
        >
          <PlaceIcon aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.2em] text-ivory/50">New uploads are saved to</p>
          <p className="text-xl text-ivory mt-1">{place.label}</p>
          {mongodb?.enabled && mongodb.files !== null && (
            <p className="text-xs text-ivory/50 mt-1">
              MongoDB: {mongodb.files} photo{mongodb.files === 1 ? '' : 's'}, {formatBytes(mongodb.bytes)} used
            </p>
          )}
        </div>
        <Button variant="ghost" onClick={load} className="ml-auto px-3" aria-label="Refresh status" title="Refresh">
          <HiOutlineRefresh className="text-base" aria-hidden />
        </Button>
      </div>

      {!configured ? (
        mongodb?.enabled ? null : <NotConfigured status={status} />
      ) : connected ? (
        <div className="border border-gold/15 bg-ink2/60 p-6 flex flex-col gap-5">
          <h2 className="text-xl text-ivory">Google Drive</h2>

          {problem && (
            <div className="flex gap-3 border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-100" role="alert">
              <HiOutlineExclamation className="text-lg shrink-0 text-red-300" aria-hidden />
              <div className="flex flex-col gap-3">
                <p>{problem}</p>
                <Button variant="gold" onClick={connect} busy={busy === 'connect'} className="self-start">
                  Reconnect Google Drive
                </Button>
              </div>
            </div>
          )}

          <dl className="grid sm:grid-cols-[10rem_1fr] gap-x-6 gap-y-3 text-sm">
            <dt className="text-ivory/50">Account</dt>
            <dd className="text-ivory break-all">{status.email || '—'}</dd>
            <dt className="text-ivory/50">Folder</dt>
            <dd>
              {status.folderUrl ? (
                <a
                  href={status.folderUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-gold hover:text-gold-light"
                >
                  {status.folderName}
                  <HiOutlineExternalLink aria-hidden />
                </a>
              ) : (
                '—'
              )}
            </dd>
            <dt className="text-ivory/50">Connected</dt>
            <dd className="text-ivory">{status.connectedAt ? new Date(status.connectedAt).toLocaleString() : '—'}</dd>
          </dl>

          <p className="text-xs text-ivory/45 leading-relaxed">
            The website only gets access to files it creates itself, not to the rest of your Drive. Deleted photos go
            to the Google Drive bin, where they can be restored for 30 days.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Button variant="danger" onClick={disconnect} busy={busy === 'disconnect'} disabled={Boolean(busy)}>
              Disconnect
            </Button>
          </div>
        </div>
      ) : (
        <div className="border border-gold/15 bg-ink2/60 p-6 flex flex-col gap-5">
          <h2 className="text-xl text-ivory">
            Connect Google Drive{mongodb?.enabled && <span className="text-ivory/45 text-base"> (optional)</span>}
          </h2>
          {mongodb?.enabled && (
            <p className="text-sm text-ivory/60 leading-relaxed">
              Photos are already saved in MongoDB. Connect Google Drive only if you would rather keep new photos in a
              Drive folder.
            </p>
          )}
          <ul className="text-sm text-ivory/65 leading-relaxed list-disc pl-5 flex flex-col gap-1.5">
            <li>You&rsquo;ll sign in with Google and allow access. Tick the Google Drive box if asked.</li>
            <li>A folder named &ldquo;mohe-events&rdquo; is created in that Drive.</li>
            <li>The website can only see the files it creates, nothing else in your Drive.</li>
          </ul>
          {status.lastError && (
            <p className="text-sm text-red-200 border border-red-400/30 px-3 py-2" role="alert">
              Last attempt failed: {status.lastError}
            </p>
          )}
          {counts.drive > 0 && (
            <p className="text-sm text-champagne border border-gold/30 px-3 py-2">
              {counts.drive} photo{counts.drive === 1 ? ' is' : 's are'} stored in Google Drive
              {status.email ? ` (${status.email})` : ''}. Reconnect that account so they keep loading.
            </p>
          )}
          <Button variant="gold" onClick={connect} busy={busy === 'connect'} className="self-start">
            <HiOutlineCloud className="text-base" aria-hidden />
            Connect Google Drive
          </Button>
        </div>
      )}

      <div className="flex flex-wrap border border-gold/15 divide-x divide-gold/15 text-center">
        {(mongodb?.enabled || counts.mongodb > 0) && <Count label="In MongoDB" value={counts.mongodb} />}
        {(configured || counts.drive > 0) && <Count label="In Google Drive" value={counts.drive} />}
        {(destination === 'server' || counts.server > 0) && <Count label="On this server" value={counts.server} />}
        <Count label="Linked from web" value={counts.linked} />
      </div>

      {configured && (
        <p className="text-xs text-ivory/40 leading-relaxed">
          If your Google Cloud app is still in &ldquo;Testing&rdquo; mode, Google ends this connection after 7 days.
          Publish the app (Google Auth Platform → Audience → Publish app) to keep it connected.
        </p>
      )}
    </section>
  )
}

const PLACES = {
  drive: { label: 'Google Drive', icon: HiOutlineCloud },
  mongodb: { label: 'MongoDB', icon: HiOutlineDatabase },
  server: { label: 'This server', icon: HiOutlineServer },
}

function formatBytes(bytes) {
  if (!bytes) return '0 MB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`
}

function Count({ label, value }) {
  return (
    <div className="py-4 px-2 flex-1 min-w-[8rem]">
      <p className="text-2xl font-display text-gold">{value}</p>
      <p className="text-[10px] uppercase tracking-[0.18em] text-ivory/50 mt-1">{label}</p>
    </div>
  )
}

function NotConfigured({ status }) {
  return (
    <div className="border border-gold/15 bg-ink2/60 p-6 flex flex-col gap-3 text-sm">
      <h2 className="text-xl text-ivory">Google Drive is not set up</h2>
      <p className="text-ivory/60 leading-relaxed">
        Photos are saved on the server. To use Google Drive, add the Google settings to <code>backend/.env</code> and
        restart the backend.
      </p>
      {(status.missing.length > 0 || status.invalid.length > 0) && (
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
      )}
    </div>
  )
}
