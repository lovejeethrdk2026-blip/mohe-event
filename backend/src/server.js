import { existsSync } from 'node:fs'
import path from 'node:path'
import express from 'express'
import cors from 'cors'
import { config, assertConfig, driveSetup } from './config.js'
import { read, closeDb, storeLabel } from './lib/db.js'
import { errorHandler, notFound } from './lib/errors.js'
import authRoutes from './routes/auth.js'
import contentRoutes from './routes/content.js'
import siteImageRoutes from './routes/siteImages.js'
import galleryRoutes from './routes/gallery.js'
import driveRoutes from './routes/drive.js'
import enquiryRoutes from './routes/enquiries.js'
import siteContentRoutes from './routes/siteContent.js'
import { serveMedia, servePhoto, serveUploadAtWidth } from './lib/uploads.js'
import { mailEnabled } from './lib/mailer.js'
import { websitePages } from './lib/website-page.js'

assertConfig()

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', config.trustProxy)

app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff')
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  next()
})

const allowAnyOrigin = config.corsOrigins.includes('*')
app.use(
  '/api',
  cors({
    origin: allowAnyOrigin ? true : config.corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  }),
)
app.use('/api', express.json({ limit: '100kb' }))
// Search engines may fetch the API (the website's scripts need it) but should not list it.
app.use('/api', (req, res, next) => {
  res.set('X-Robots-Tag', 'noindex')
  next()
})

app.get('/api/health', (req, res) => res.json({ ok: true }))
app.use('/api/auth', authRoutes)
app.use('/api/content', contentRoutes)
app.use('/api/site-images', siteImageRoutes)
app.use('/api/gallery', galleryRoutes)
app.use('/api/drive', driveRoutes)
app.use('/api/enquiries', enquiryRoutes)
app.use('/api', siteContentRoutes)
app.use('/api', notFound)

// Uploaded images. Names are random and never reused, so they can be cached forever.
// ?w=480 (etc.) gives a smaller copy; on /media and /photos too.
app.get('/uploads/:name', serveUploadAtWidth)
app.use(
  '/uploads',
  express.static(config.uploadDir, {
    immutable: true,
    maxAge: '365d',
    index: false,
    setHeaders: (res) => res.set('Cross-Origin-Resource-Policy', 'cross-origin'),
  }),
)
app.use('/uploads', notFound)

// Images stored in Google Drive, served through a local cache.
app.get('/media/:name', serveMedia)
app.use('/media', notFound)

// Images stored in MongoDB, served through a local cache.
app.get('/photos/:name', servePhoto)
app.use('/photos', notFound)

// Optional: serve the built admin app (admin/dist) at /admin/ from this same server.
if (config.adminDist) {
  if (!existsSync(path.join(config.adminDist, 'index.html'))) {
    console.warn(`ADMIN_DIST is set but ${config.adminDist}/index.html was not found. Run "npm run build" in admin/.`)
  } else {
    // The admin build uses relative asset paths, so it needs the trailing slash.
    app.get(/^\/admin$/, (req, res) => res.redirect(301, '/admin/'))
    app.use('/admin', (req, res, next) => {
      res.set('X-Robots-Tag', 'noindex, nofollow')
      res.set('X-Frame-Options', 'DENY')
      next()
    })
    app.use('/admin', express.static(config.adminDist, { maxAge: '1h' }))
    app.use('/admin', notFound)
  }
}

// Optional: serve the built public website (frontend/dist) from this same server.
// The page is built on each request with the current content (lib/website-page.js),
// and robots.txt and sitemap.xml are made from the current content too.
if (config.frontendDist) {
  if (!existsSync(path.join(config.frontendDist, 'index.html'))) {
    console.warn(`FRONTEND_DIST is set but ${config.frontendDist}/index.html was not found. Run "npm run build" in frontend/.`)
  } else {
    const pages = websitePages(config.frontendDist)
    const send = (type, make) => async (req, res, next) => {
      try {
        const body = await make(req)
        if (body === null) return notFound(req, res, next)
        res.set('Cache-Control', 'no-cache').type(type).send(body)
      } catch (err) {
        next(err)
      }
    }
    app.get('/robots.txt', send('text/plain', pages.robots))
    app.get('/sitemap.xml', send('application/xml', pages.sitemap))
    app.get('/index.html', (req, res) => res.redirect(301, '/'))
    app.use(express.static(config.frontendDist, { index: false, maxAge: '1h' }))
    // The site is one page: other addresses show it too, but answer "not found" so they aren't listed.
    app.get(/.*/, async (req, res, next) => {
      try {
        const html = await pages.html(req)
        res.status(req.path === '/' ? 200 : 404).set('Cache-Control', 'no-cache').type('html').send(html)
      } catch (err) {
        next(err)
      }
    })
  }
}

app.use(errorHandler)

try {
  await read() // connect and load (or create) the site data before accepting requests
} catch (err) {
  console.error(`\n${err.message}\n`)
  process.exit(1)
}

app.listen(config.port, () => {
  console.log(`Mohe Events API running on http://localhost:${config.port}`)
  console.log(`  content: ${storeLabel()}`)
  console.log(`  uploads: ${config.uploadDir}`)
  console.log(`  enquiry emails: ${mailEnabled ? 'on' : 'off'}`)
  console.log(`  google drive: ${driveSetup.enabled ? 'available (connect it in the admin Storage tab)' : 'off'}`)
})

// Finish pending saves and close the database connection on shutdown.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    closeDb()
      .catch(() => {})
      .finally(() => process.exit(0))
  })
}
