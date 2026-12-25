// The public website's HTML when this server serves the site (FRONTEND_DIST):
// the built index.html with the current content filled in (see seo-page.js),
// so search engines and link previews always see the latest text.
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { read } from './db.js'
import { renderPage, robotsTxt, sitemapXml, resolveSiteUrl } from './seo-page.js'

/** "https://example.com" for this request, or "" if the Host header looks wrong. */
export function requestOrigin(req) {
  const host = req.get('host') || ''
  return /^[a-z0-9.-]+(:\d{1,5})?$/i.test(host) ? `${req.protocol}://${host}` : ''
}

/** Builds pages from frontendDist/index.html; re-reads it when a new build replaces it. */
export function websitePages(distDir) {
  const file = path.join(distDir, 'index.html')
  let template = ''
  let templateTime = 0
  let cache = new WeakMap() // content snapshot → Map(origin → html)

  async function currentTemplate() {
    const { mtimeMs } = await stat(file)
    if (!template || mtimeMs !== templateTime) {
      template = await readFile(file, 'utf8')
      templateTime = mtimeMs
      cache = new WeakMap()
    }
    return template
  }

  return {
    async html(req) {
      const [tpl, db] = await Promise.all([currentTemplate(), read()])
      const origin = requestOrigin(req)
      let pages = cache.get(db)
      if (!pages) cache.set(db, (pages = new Map()))
      if (!pages.has(origin)) {
        if (pages.size >= 4) pages.clear() // only a few addresses are expected (e.g. with and without www)
        pages.set(origin, renderPage(tpl, db, { siteUrl: origin }))
      }
      return pages.get(origin)
    },

    async robots(req) {
      return robotsTxt(resolveSiteUrl(await read(), requestOrigin(req)))
    },

    async sitemap(req) {
      return sitemapXml(await read(), { siteUrl: requestOrigin(req) })
    },
  }
}
