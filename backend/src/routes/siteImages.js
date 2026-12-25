import { Router } from 'express'
import { mutate, read } from '../lib/db.js'
import { requireAdmin } from '../lib/auth.js'
import { HttpError } from '../lib/errors.js'
import { upload, uploadVideo, verifyFiles, storeFiles, removeIfUnused, cleanupOnError } from '../lib/uploads.js'
import { parseAlt, parseImageUrl } from '../lib/validate.js'
import { DEFAULT_SITE_IMAGES } from '../defaults.js'

const router = Router()

router.get('/', async (req, res) => {
  const db = await read()
  res.json(db.siteImages)
})

// Replace a slot's image (multipart "image" file OR "url" field) and/or its alt text.
router.put(
  '/:key',
  requireAdmin,
  upload.single('image'),
  cleanupOnError(async (req, res) => {
    const { key } = req.params
    const file = req.file
    if (file) await verifyFiles([file])
    const url = parseImageUrl(req.body?.url)
    const alt = parseAlt(req.body?.alt)
    if (file && url) throw new HttpError(400, 'Send either an uploaded image or an image URL, not both.')
    if (!file && !url && alt === undefined) throw new HttpError(400, 'Nothing to update.')
    if (!Object.hasOwn((await read()).siteImages, key)) throw new HttpError(404, 'Unknown image slot.')

    const [uploadedSrc] = file ? await storeFiles(req, [file]) : []
    let previousSrc
    const { slot, db } = await mutate((db) => {
      const slot = db.siteImages[key]
      if (!slot || !Object.hasOwn(db.siteImages, key)) throw new HttpError(404, 'Unknown image slot.')
      const nextSrc = uploadedSrc || url
      if (nextSrc) {
        previousSrc = slot.src
        slot.src = nextSrc
      }
      if (alt !== undefined) slot.alt = alt
      slot.updatedAt = new Date().toISOString()
      return { slot, db }
    })
    if (previousSrc) await removeIfUnused(previousSrc, db)
    res.json(slot)
  }),
)

/** The slot of a request, when it is one that can have a background video. */
function videoSlot(db, key) {
  const slot = Object.hasOwn(db.siteImages, key) ? db.siteImages[key] : null
  if (!slot) throw new HttpError(404, 'Unknown image slot.')
  if (!slot.videoAllowed) throw new HttpError(400, `${slot.label} cannot have a video.`)
  return slot
}

// Set a slot's background video (multipart "video" file). It plays over the slot's photo.
router.put(
  '/:key/video',
  requireAdmin,
  uploadVideo.single('video'),
  cleanupOnError(async (req, res) => {
    const { key } = req.params
    const file = req.file
    if (!file) throw new HttpError(400, 'Choose a video to upload.')
    await verifyFiles([file])
    videoSlot(await read(), key)

    const [uploadedSrc] = await storeFiles(req, [file])
    let previousSrc
    const { slot, db } = await mutate((db) => {
      const slot = videoSlot(db, key)
      previousSrc = slot.video
      slot.video = uploadedSrc
      slot.updatedAt = new Date().toISOString()
      return { slot, db }
    })
    if (previousSrc) await removeIfUnused(previousSrc, db)
    res.json(slot)
  }),
)

// Remove a slot's background video: the website shows the photo again.
router.delete('/:key/video', requireAdmin, async (req, res) => {
  let previousSrc
  const { slot, db } = await mutate((db) => {
    const slot = videoSlot(db, req.params.key)
    previousSrc = slot.video
    delete slot.video
    slot.updatedAt = new Date().toISOString()
    return { slot, db }
  })
  if (previousSrc) await removeIfUnused(previousSrc, db)
  res.json(slot)
})

router.post('/:key/reset', requireAdmin, async (req, res) => {
  const { key } = req.params
  const def = Object.hasOwn(DEFAULT_SITE_IMAGES, key) ? DEFAULT_SITE_IMAGES[key] : null
  if (!def) throw new HttpError(404, 'Unknown image slot.')
  let previousSrc
  const { slot, db } = await mutate((db) => {
    const slot = db.siteImages[key]
    previousSrc = slot.src
    slot.src = def.src
    slot.alt = def.alt
    slot.updatedAt = new Date().toISOString()
    return { slot, db }
  })
  await removeIfUnused(previousSrc, db)
  res.json(slot)
})

export default router
