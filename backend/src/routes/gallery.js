import { Router } from 'express'
import { mutate, read, newId } from '../lib/db.js'
import { requireAdmin } from '../lib/auth.js'
import { HttpError } from '../lib/errors.js'
import { upload, verifyFiles, storeFiles, removeIfUnused, cleanupOnError } from '../lib/uploads.js'
import { parseAlt, parseBool, parseImageUrl, altFromFilename } from '../lib/validate.js'

const router = Router()

router.get('/', async (req, res) => {
  const db = await read()
  res.json(db.gallery)
})

// Add images: multipart "images" files (up to 20) OR a single "url".
// Optional "alt" (applied to every new image) and "tall".
router.post(
  '/',
  requireAdmin,
  upload.array('images', 20),
  cleanupOnError(async (req, res) => {
    const files = req.files || []
    if (files.length) await verifyFiles(files)
    const url = parseImageUrl(req.body?.url)
    const alt = parseAlt(req.body?.alt)
    const tall = parseBool(req.body?.tall) ?? false
    if (files.length && url) throw new HttpError(400, 'Send either uploaded images or an image URL, not both.')
    if (!files.length && !url) throw new HttpError(400, 'Choose at least one image or enter an image URL.')

    const now = new Date().toISOString()
    const srcs = files.length ? await storeFiles(req, files) : []
    const sources = files.length
      ? files.map((f, i) => ({ src: srcs[i], alt: alt || altFromFilename(f.originalname) }))
      : [{ src: url, alt: alt || '' }]
    const items = sources.map((s) => ({ id: newId(), ...s, tall, createdAt: now }))

    const gallery = await mutate((db) => {
      db.gallery.push(...items)
      return db.gallery
    })
    res.status(201).json({ items, gallery })
  }),
)

// Set the full display order. Body: { ids: [...] } containing every gallery id once.
router.put('/order', requireAdmin, async (req, res) => {
  const ids = req.body?.ids
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
    throw new HttpError(400, 'Expected { ids: [...] }.')
  }
  const gallery = await mutate((db) => {
    const byId = new Map(db.gallery.map((g) => [g.id, g]))
    if (ids.length !== byId.size || new Set(ids).size !== ids.length || !ids.every((id) => byId.has(id))) {
      throw new HttpError(409, 'The gallery changed since you loaded it. Reload and try again.')
    }
    db.gallery = ids.map((id) => byId.get(id))
    return db.gallery
  })
  res.json(gallery)
})

// Edit one image: alt text, tall flag, and/or replace the picture (file "image" or "url").
router.patch(
  '/:id',
  requireAdmin,
  upload.single('image'),
  cleanupOnError(async (req, res) => {
    const file = req.file
    if (file) await verifyFiles([file])
    const url = parseImageUrl(req.body?.url)
    const alt = parseAlt(req.body?.alt)
    const tall = parseBool(req.body?.tall)
    if (file && url) throw new HttpError(400, 'Send either an uploaded image or an image URL, not both.')
    if (!(await read()).gallery.some((g) => g.id === req.params.id)) {
      throw new HttpError(404, 'That image no longer exists.')
    }

    const [uploadedSrc] = file ? await storeFiles(req, [file]) : []
    let previousSrc
    const { item, db } = await mutate((db) => {
      const item = db.gallery.find((g) => g.id === req.params.id)
      if (!item) throw new HttpError(404, 'That image no longer exists.')
      const nextSrc = uploadedSrc || url
      if (nextSrc) {
        previousSrc = item.src
        item.src = nextSrc
      }
      if (alt !== undefined) item.alt = alt
      if (tall !== undefined) item.tall = tall
      item.updatedAt = new Date().toISOString()
      return { item, db }
    })
    if (previousSrc) await removeIfUnused(previousSrc, db)
    res.json(item)
  }),
)

router.delete('/:id', requireAdmin, async (req, res) => {
  let removed
  const db = await mutate((db) => {
    const index = db.gallery.findIndex((g) => g.id === req.params.id)
    if (index === -1) throw new HttpError(404, 'That image no longer exists.')
    ;[removed] = db.gallery.splice(index, 1)
    return db
  })
  await removeIfUnused(removed.src, db)
  res.json({ ok: true, gallery: db.gallery })
})

export default router
