// Puts the current site content into index.html for search engines and link
// previews (title, description, preview tags, business details, page text),
// and writes robots.txt and sitemap.xml next to it in the build.
//
// Build: loads the content from the backend at VITE_API_URL (or SEO_CONTENT_URL).
// If that is not set or not reachable, the default content is used.
// Development: loads the content from the local backend on every page load.
//
// The page-building code is shared with the backend: backend/src/lib/seo-page.js.
import { renderPage, robotsTxt, sitemapXml, resolveSiteUrl } from '../backend/src/lib/seo-page.js'
import { DEFAULT_SITE_IMAGES, DEFAULT_GALLERY, DEFAULT_SETTINGS, DEFAULT_COLLECTIONS } from '../backend/src/defaults.js'

const DEFAULT_CONTENT = {
  siteImages: DEFAULT_SITE_IMAGES,
  gallery: DEFAULT_GALLERY,
  settings: DEFAULT_SETTINGS,
  collections: DEFAULT_COLLECTIONS,
}

/** The backend's address without a trailing "/" or "/api", as in src/lib/api.js. */
const backendBase = (url) => (url || '').trim().replace(/(\/api)?\/*$/, '')

async function fetchContent(apiBase) {
  const res = await fetch(`${backendBase(apiBase)}/api/content`, { signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw new Error(`the backend answered ${res.status}`)
  return res.json()
}

/**
 * @param {object} options
 * @param {string} options.apiUrl      backend address the built site talks to (VITE_API_URL)
 * @param {string} options.contentUrl  backend to read the content from at build time, if different
 * @param {string} options.siteUrl     website address when the admin has not set one (SITE_URL, or Netlify's URL)
 * @param {string} options.devBackend  local backend used during development
 */
export default function seoPlugin({ apiUrl: rawApiUrl = '', contentUrl = '', siteUrl = '', devBackend }) {
  const apiUrl = backendBase(rawApiUrl)
  let isBuild = false
  let content = DEFAULT_CONTENT
  let devServer = null
  // Address of the development server, e.g. "http://localhost:5175/".
  const devOrigin = () => devServer?.resolvedUrls?.local?.[0] || ''

  const devContent = () => fetchContent(devBackend).catch(() => DEFAULT_CONTENT)

  return {
    name: 'mohe-seo',

    configResolved(config) {
      isBuild = config.command === 'build'
    },

    async buildStart() {
      if (!isBuild) return
      const source = contentUrl || apiUrl
      if (!source) {
        this.warn('VITE_API_URL is not set: the page text for search engines uses the default content.')
        return
      }
      try {
        content = await fetchContent(source)
      } catch (err) {
        this.warn(`Could not load the content from ${source} (${err.message}): the page text for search engines uses the default content.`)
      }
    },

    transformIndexHtml: {
      order: 'post',
      async handler(html) {
        if (isBuild) return renderPage(html, content, { siteUrl, assetBase: apiUrl })
        return renderPage(html, await devContent(), { siteUrl: siteUrl || devOrigin() })
      },
    },

    generateBundle() {
      const url = resolveSiteUrl(content, siteUrl)
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(url) })
      const sitemap = sitemapXml(content, { siteUrl, assetBase: apiUrl })
      if (sitemap) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap })
      else this.warn('No website address yet (admin → Brand & SEO, or SITE_URL): sitemap.xml was not created.')
    },

    configureServer(server) {
      devServer = server
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0]
        if (path !== '/robots.txt' && path !== '/sitemap.xml') return next()
        const data = await devContent()
        const url = resolveSiteUrl(data, siteUrl || devOrigin())
        const body = path === '/robots.txt' ? robotsTxt(url) : sitemapXml(data, { siteUrl: siteUrl || devOrigin() })
        res.setHeader('Content-Type', path === '/robots.txt' ? 'text/plain; charset=utf-8' : 'application/xml; charset=utf-8')
        res.end(body)
      })
    },
  }
}
