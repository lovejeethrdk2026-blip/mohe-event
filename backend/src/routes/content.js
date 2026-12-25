import { Router } from 'express'
import { read } from '../lib/db.js'

const router = Router()

// Everything the public website needs, in one request.
router.get('/', async (req, res) => {
  const db = await read()
  res.set('Cache-Control', 'no-cache')
  res.json({
    siteImages: db.siteImages,
    gallery: db.gallery,
    settings: db.settings,
    collections: db.collections,
  })
})

export default router
