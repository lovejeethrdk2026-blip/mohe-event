// When the website is hosted as static files (e.g. on Netlify), the text that
// search engines and link previews read is written into it at build time.
// With SITE_REBUILD_HOOK set (a Netlify "build hook" address), the backend
// asks for a new build a short while after the last change in the admin app,
// so several edits in a row cause one rebuild.
import { config } from '../config.js'

let timer = null

async function trigger() {
  timer = null
  try {
    const res = await fetch(config.siteRebuildHook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(15000),
    })
    // The hook address is a secret, so it is never printed.
    if (res.ok) console.log('Asked the website host to rebuild the site with the latest content.')
    else console.warn(`The website host refused the rebuild request (${res.status}). Check SITE_REBUILD_HOOK.`)
  } catch (err) {
    console.warn(`Could not ask the website host to rebuild the site: ${err.message}`)
  }
}

/** Call after the public content changed. Does nothing unless SITE_REBUILD_HOOK is set. */
export function scheduleSiteRebuild() {
  if (!config.siteRebuildHook) return
  clearTimeout(timer)
  timer = setTimeout(trigger, config.siteRebuildDelayMs)
  timer.unref?.()
}
