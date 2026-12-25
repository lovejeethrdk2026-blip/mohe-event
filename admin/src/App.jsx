import { useCallback, useEffect, useState } from 'react'
import { api } from './lib/api.js'
import { ToastProvider } from './components/Toast.jsx'
import Login from './components/Login.jsx'
import Dashboard from './components/Dashboard.jsx'
import { Spinner } from './components/ui.jsx'

const TOKEN_KEY = 'mohe-admin-token'

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [checking, setChecking] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))
  const [signedOutReason, setSignedOutReason] = useState('')

  const signOut = useCallback((reason = '') => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setSignedOutReason(reason)
  }, [])

  const signIn = useCallback((newToken) => {
    localStorage.setItem(TOKEN_KEY, newToken)
    setSignedOutReason('')
    setToken(newToken)
  }, [])

  // Check a remembered session once on load.
  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY)
    if (!saved) return
    let cancelled = false
    api
      .me(saved)
      .catch((err) => {
        if (!cancelled && err.status === 401) signOut('Your session has expired. Sign in again.')
      })
      .finally(() => !cancelled && setChecking(false))
    return () => {
      cancelled = true
    }
  }, [signOut])

  return (
    <ToastProvider>
      <div className="min-h-screen bg-ink text-ivory font-sans">
        {checking ? (
          <div className="min-h-screen flex items-center justify-center text-gold">
            <Spinner className="w-6 h-6" />
          </div>
        ) : token ? (
          <Dashboard token={token} onSignOut={signOut} />
        ) : (
          <Login onSignIn={signIn} notice={signedOutReason} />
        )}
      </div>
    </ToastProvider>
  )
}
