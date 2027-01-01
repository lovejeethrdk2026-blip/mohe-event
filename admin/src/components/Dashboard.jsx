import { useCallback, useEffect, useState } from 'react'
import {
  HiOutlineCloud,
  HiOutlineDocumentText,
  HiOutlineExternalLink,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineLogout,
  HiOutlinePhotograph,
  HiOutlineViewGrid,
} from 'react-icons/hi'
import { api } from '../lib/api.js'
import { confirmDiscard } from '../lib/unsaved.js'
import { BRAND_NAME, SITE_URL } from '../lib/config.js'
import { useToast } from './Toast.jsx'
import { Button, Spinner } from './ui.jsx'
import SiteImagesPanel from './SiteImagesPanel.jsx'
import GalleryPanel from './GalleryPanel.jsx'
import StoragePanel from './StoragePanel.jsx'
import EmailPanel from './EmailPanel.jsx'
import ContentPanel from './ContentPanel.jsx'

const TABS = [
  { id: 'gallery', label: 'Gallery', icon: HiOutlineViewGrid },
  { id: 'site', label: 'Site Images', icon: HiOutlinePhotograph },
  { id: 'text', label: 'Text & Captions', icon: HiOutlineDocumentText },
  { id: 'contact', label: 'Contact & Social', icon: HiOutlinePhone },
  { id: 'storage', label: 'Storage', icon: HiOutlineCloud },
  { id: 'email', label: 'Email', icon: HiOutlineMail },
]

// Result codes the backend adds (?drive=...) when Google sends the admin back here.
const DRIVE_RESULTS = {
  connected: ['Google Drive connected. New uploads will be saved there.', 'success'],
  denied: ['Google sign-in was cancelled.', 'error'],
  scope: ['Google Drive access was not allowed. Connect again and tick the Google Drive box.', 'error'],
  wrong_account: ['That is a different Google account from the one holding your photos.', 'error'],
  folder: ['The Google Drive folder could not be used. See the Storage tab.', 'error'],
  failed: ['Could not connect Google Drive. See the Storage tab for details.', 'error'],
}

// The same for a Gmail sign-in (?gmail=...).
const GMAIL_RESULTS = {
  connected: ['Gmail connected. Send a test email to check it.', 'success'],
  denied: ['Google sign-in was cancelled.', 'error'],
  scope: ['Permission to send email was not given. Connect again and tick the box for sending email.', 'error'],
  failed: ['Could not connect Gmail. See the Email tab for details.', 'error'],
}

export default function Dashboard({ token, onSignOut }) {
  const notify = useToast()
  const [tab, setTab] = useState(() => {
    const fromHash = location.hash.slice(1).split('/')[0]
    return TABS.some((t) => t.id === fromHash) ? fromHash : 'gallery'
  })
  const [content, setContent] = useState(null)
  const [schema, setSchema] = useState(null)
  const [loadError, setLoadError] = useState('')

  const load = useCallback(async () => {
    setLoadError('')
    try {
      const [data, form] = await Promise.all([api.content(), api.schema(token)])
      setContent({
        siteImages: data.siteImages,
        gallery: data.gallery,
        settings: data.settings,
        collections: data.collections,
      })
      setSchema(form)
    } catch (err) {
      if (err.status === 401) onSignOut('Your session has expired. Sign in again.')
      else setLoadError(err.message)
    }
  }, [token, onSignOut])

  useEffect(() => {
    load()
  }, [load])

  // Show the outcome of a Google sign-in, then tidy the address bar.
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const results = params.has('gmail') ? GMAIL_RESULTS : DRIVE_RESULTS
    const result = params.get('gmail') || params.get('drive')
    if (!result) return
    const [message, type] = results[result] || results.failed
    notify(message, type)
    history.replaceState(null, '', location.pathname + location.hash)
  }, [notify])

  useEffect(() => {
    if (location.hash.slice(1).split('/')[0] !== tab) history.replaceState(null, '', `#${tab}`)
    window.scrollTo(0, 0)
  }, [tab])

  const switchTab = (id) => {
    if (id !== tab && confirmDiscard()) setTab(id)
  }

  /** Run an authenticated API call; sign out on an expired session, toast other errors. */
  const call = useCallback(
    async (fn, ...args) => {
      try {
        return await fn(token, ...args)
      } catch (err) {
        if (err.status === 401) onSignOut('Your session has expired. Sign in again.')
        else notify(err.message, 'error')
        if (err.status === 409) load()
        throw err
      }
    },
    [token, onSignOut, notify, load],
  )

  const setGallery = useCallback(
    (next) => setContent((c) => ({ ...c, gallery: typeof next === 'function' ? next(c.gallery) : next })),
    [],
  )
  const setSiteImage = useCallback(
    (slot) => setContent((c) => ({ ...c, siteImages: { ...c.siteImages, [slot.key]: slot } })),
    [],
  )
  const setSettingsGroup = useCallback(
    (group, values) => setContent((c) => ({ ...c, settings: { ...c.settings, [group]: values } })),
    [],
  )
  const setList = useCallback(
    (name, items) => setContent((c) => ({ ...c, collections: { ...c.collections, [name]: items } })),
    [],
  )

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-gold/15 bg-ink/90 backdrop-blur">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center gap-6">
          <div className="flex items-baseline gap-3 min-w-0 shrink">
            <span className="font-display text-lg text-ivory truncate">{BRAND_NAME}</span>
            <span className="hidden sm:inline text-[10px] uppercase tracking-[0.3em] text-gold">Admin</span>
          </div>

          <nav className="flex items-center ml-auto md:ml-6 shrink-0" aria-label="Admin sections">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => switchTab(id)}
                aria-label={label}
                aria-current={tab === id ? 'page' : undefined}
                title={label}
                className={`flex items-center gap-2 px-3 xl:px-4 h-16 text-xs uppercase tracking-[0.16em] border-b-2 transition-colors gold-ring whitespace-nowrap ${
                  tab === id ? 'border-gold text-gold' : 'border-transparent text-ivory/60 hover:text-ivory'
                }`}
              >
                <Icon className="text-base" aria-hidden />
                <span className="hidden xl:inline">{label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:ml-auto">
            <a
              href={SITE_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 px-3 py-2 text-xs uppercase tracking-[0.18em] text-ivory/60 hover:text-gold transition-colors gold-ring"
            >
              <HiOutlineExternalLink className="text-base" aria-hidden />
              <span className="hidden xl:inline">View site</span>
            </a>
            <Button variant="ghost" onClick={() => onSignOut()} className="px-3" aria-label="Sign out">
              <HiOutlineLogout className="text-base" aria-hidden />
              <span className="hidden xl:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8 py-10">
        {loadError ? (
          <div className="glass p-8 max-w-lg mx-auto text-center flex flex-col items-center gap-4">
            <p className="text-red-200">{loadError}</p>
            <Button onClick={load}>Try again</Button>
          </div>
        ) : !content || !schema ? (
          <div className="py-24 flex justify-center text-gold">
            <Spinner className="w-6 h-6" />
          </div>
        ) : tab === 'gallery' ? (
          <GalleryPanel gallery={content.gallery} setGallery={setGallery} call={call} />
        ) : tab === 'storage' ? (
          <StoragePanel call={call} />
        ) : tab === 'email' ? (
          <EmailPanel call={call} />
        ) : tab === 'text' || tab === 'contact' ? (
          <ContentPanel
            key={tab}
            tab={tab}
            title={tab === 'text' ? 'Text & Captions' : 'Contact & Social'}
            intro={
              tab === 'contact'
                ? 'Phone, email, address, map and social media links shown on the website.'
                : undefined
            }
            schema={schema}
            content={content}
            onSettingsSaved={setSettingsGroup}
            onListChanged={setList}
            call={call}
          />
        ) : (
          <SiteImagesPanel siteImages={content.siteImages} onSaved={setSiteImage} call={call} videoMaxMb={schema.limits?.videoMb} />
        )}
      </main>
    </div>
  )
}
