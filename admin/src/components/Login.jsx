import { useState } from 'react'
import { HiOutlineLockClosed } from 'react-icons/hi'
import { api } from '../lib/api.js'
import { BRAND_NAME, SITE_URL } from '../lib/config.js'
import { Button, Field, inputClass } from './ui.jsx'

export default function Login({ onSignIn, notice }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!password) return setError('Enter the admin password.')
    setBusy(true)
    setError('')
    try {
      const { token } = await api.login(password)
      onSignIn(token)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-ink-gradient">
      <form onSubmit={submit} className="glass w-full max-w-sm p-8 sm:p-10 flex flex-col gap-6" noValidate>
        <div className="flex flex-col items-center text-center gap-3">
          <span className="w-12 h-12 border border-gold/50 flex items-center justify-center text-gold text-xl">
            <HiOutlineLockClosed aria-hidden />
          </span>
          <h1 className="text-2xl text-ivory">{BRAND_NAME}</h1>
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold">Admin Panel</p>
        </div>

        {notice && !error && (
          <p className="text-sm text-champagne/90 border border-gold/25 px-3 py-2 text-center">{notice}</p>
        )}

        <Field label="Password" htmlFor="admin-password">
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'login-error' : undefined}
          />
        </Field>

        {error && (
          <p id="login-error" role="alert" className="text-sm text-red-300 -mt-3">
            {error}
          </p>
        )}

        <Button type="submit" variant="gold" busy={busy} className="py-3">
          Sign in
        </Button>

        <a href={SITE_URL} className="text-center text-xs text-ivory/50 hover:text-gold transition-colors">
          &larr; Back to website
        </a>
      </form>
    </div>
  )
}
