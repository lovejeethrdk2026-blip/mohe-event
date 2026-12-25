import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api, resolveSrc } from '../lib/api.js'
import { SITE_IMAGES, PORTFOLIO_IMAGES, FALLBACK_SETTINGS, FALLBACK_COLLECTIONS } from '../data/content.js'

const withIds = (items, prefix) => items.map((item, i) => ({ id: `${prefix}-${i}`, ...item }))

// Used when the backend can't be reached, so the site never shows up empty.
const FALLBACK = {
  siteImages: SITE_IMAGES,
  gallery: withIds(PORTFOLIO_IMAGES, 'default'),
  settings: FALLBACK_SETTINGS,
  collections: Object.fromEntries(
    Object.entries(FALLBACK_COLLECTIONS).map(([name, items]) => [name, withIds(items, name)]),
  ),
}

// While loading, text uses the fallbacks (hidden behind the intro loader);
// images wait for the real data so a wrong photo never flashes.
const INITIAL = { ...FALLBACK, siteImages: {}, gallery: [], status: 'loading' }

const ContentContext = createContext(INITIAL)

function merge(data) {
  const settings = { ...FALLBACK.settings }
  for (const [group, values] of Object.entries(data.settings || {})) {
    settings[group] = { ...FALLBACK.settings[group], ...values }
  }
  const collections = { ...FALLBACK.collections }
  for (const [name, items] of Object.entries(data.collections || {})) {
    if (Array.isArray(items)) collections[name] = items
  }
  return {
    siteImages: { ...FALLBACK.siteImages, ...data.siteImages },
    gallery: Array.isArray(data.gallery) ? data.gallery : [],
    settings,
    collections,
    status: 'ready',
  }
}

export function ContentProvider({ children }) {
  const [state, setState] = useState(INITIAL)

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 6000)

    api
      .content({ signal: controller.signal })
      .then((data) => {
        if (!cancelled) setState(merge(data))
      })
      .catch(() => {
        if (!cancelled) setState({ ...FALLBACK, status: 'fallback' })
      })
      .finally(() => clearTimeout(timer))

    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [])

  // Browser tab title and search description from the admin's Brand settings.
  const { pageTitle, metaDescription } = state.settings.brand
  useEffect(() => {
    if (pageTitle) document.title = pageTitle
    if (metaDescription) document.querySelector('meta[name="description"]')?.setAttribute('content', metaDescription)
  }, [pageTitle, metaDescription])

  return <ContentContext.Provider value={state}>{children}</ContentContext.Provider>
}

export function useContent() {
  return useContext(ContentContext)
}

/** All editable text groups: brand, contact, hero, about, *Section headings... */
export function useSettings() {
  return useContent().settings
}

/** One editable list: socials, stats, services, whyUs, process, testimonials. */
export function useList(name) {
  return useContent().collections[name] || []
}

/** { src, alt, video } for a named site image slot ("hero", "about", "testimonials"). video is '' when the slot has none. */
export function useSiteImage(key) {
  const { siteImages } = useContent()
  const slot = siteImages[key]
  return { src: resolveSrc(slot?.src), alt: slot?.alt ?? '', video: resolveSrc(slot?.video) }
}

/** Gallery images with browser-ready URLs. */
export function useGallery() {
  const { gallery, status } = useContent()
  const images = useMemo(() => gallery.map((img) => ({ ...img, src: resolveSrc(img.src) })), [gallery])
  return { images, status }
}
