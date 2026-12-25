// Small shared building blocks for the admin panel.
import { useEffect, useState } from 'react'

export function Button({ variant = 'outline', busy = false, className = '', children, ...props }) {
  const styles = {
    gold: 'bg-gold text-ink border-gold hover:bg-gold-light hover:border-gold-light',
    outline: 'border-gold/40 text-ivory hover:border-gold hover:text-gold',
    ghost: 'border-transparent text-ivory/70 hover:text-gold',
    danger: 'border-red-400/40 text-red-200 hover:border-red-400 hover:bg-red-500/10',
  }
  return (
    <button
      {...props}
      disabled={props.disabled || busy}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 border text-xs uppercase tracking-[0.18em] transition-colors duration-200 disabled:opacity-40 disabled:pointer-events-none gold-ring ${styles[variant]} ${className}`}
    >
      {busy && <Spinner />}
      {children}
    </button>
  )
}

export function Spinner({ className = '' }) {
  return (
    <span
      className={`inline-block w-3.5 h-3.5 border-2 border-current border-r-transparent rounded-full animate-spin ${className}`}
      aria-hidden
    />
  )
}

export function Field({ label, hint, children, htmlFor }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[11px] uppercase tracking-[0.2em] text-ivory/55">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-ivory/40">{hint}</p>}
    </div>
  )
}

export const inputClass =
  'w-full bg-ink border border-gold/20 px-3 py-2 text-sm text-ivory placeholder:text-ivory/30 focus:border-gold focus:outline-none transition-colors'

/** Object URL for a File, revoked automatically. */
export function useObjectUrl(file) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!file) {
      setUrl('')
      return
    }
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  return url
}

export function isHttpUrl(text) {
  try {
    const u = new URL(text.trim())
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

export const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/gif'
export const VIDEO_ACCEPT = 'video/mp4,video/webm'
