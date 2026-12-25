import { promises as fs, mkdirSync } from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import multer from 'multer'
import { config } from '../config.js'
import { read } from './db.js'
import { HttpError } from './errors.js'
import {
  CACHE_DIR,
  MEDIA_NAME,
  MEDIA_PREFIX,
  ensureCached,
  isDriveActive,
  trashDriveFile,
  uploadToDrive,
} from './drive.js'
import {
  PHOTO_CACHE_DIR,
  PHOTO_NAME,
  PHOTO_PREFIX,
  deleteFromMongo,
  ensurePhotoCached,
  mongoPhotosEnabled,
  uploadToMongo,
} from './photos-mongo.js'
import { optimizeUpload, removePhotoCopies, requestedWidth, sendPhoto } from './photo-sizes.js'

// SVG is deliberately not accepted: it can carry scripts.
const TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
}

// Background videos. They are stored as uploaded: the server does not convert or shrink them.
// (.mov is not accepted: most browsers other than Safari can't play it.)
const VIDEO_TYPES = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
}
const extensionOf = (file) => TYPES[file.mimetype] ?? VIDEO_TYPES[file.mimetype]
const isVideo = (file) => Object.hasOwn(VIDEO_TYPES, file.mimetype)

export const PUBLIC_PREFIX = '/uploads/'
/** Names multer gives uploads kept on this server (see filename below). */
const UPLOAD_NAME = /^\d+-[a-f0-9]{16}\.(jpg|png|webp|avif|gif|mp4|webm)$/

mkdirSync(config.uploadDir, { recursive: true })

export const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${randomBytes(8).toString('hex')}${TYPES[file.mimetype]}`),
  }),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 20 },
  fileFilter: (req, file, cb) => {
    if (TYPES[file.mimetype]) return cb(null, true)
    cb(new HttpError(400, `"${file.originalname}" is not a supported image. Use JPG, PNG, WebP, AVIF or GIF.`))
  },
})

/** One background video (form field "video"), up to MAX_VIDEO_MB. */
export const uploadVideo = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${randomBytes(8).toString('hex')}${VIDEO_TYPES[file.mimetype]}`),
  }),
  limits: { fileSize: config.maxVideoMb * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (isVideo(file)) return cb(null, true)
    cb(new HttpError(400, `"${file.originalname}" is not a supported video. Use MP4 or WebM.`))
  },
})

// Check the file really is the type the browser claimed, by its first bytes.
function matchesSignature(buf, mimetype) {
  const ascii = (start, end) => buf.subarray(start, end).toString('latin1')
  switch (mimetype) {
    case 'image/jpeg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
    case 'image/png':
      return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    case 'image/gif':
      return ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a'
    case 'image/webp':
      return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP'
    case 'image/avif':
      return ascii(4, 8) === 'ftyp' && ['avif', 'avis'].includes(ascii(8, 12))
    case 'video/mp4':
      return ascii(4, 8) === 'ftyp'
    case 'video/webm':
      return buf.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
    default:
      return false
  }
}

export async function verifyFiles(files) {
  for (const file of files) {
    const handle = await fs.open(file.path, 'r')
    try {
      const buf = Buffer.alloc(16)
      await handle.read(buf, 0, 16, 0)
      if (!matchesSignature(buf, file.mimetype)) {
        throw new HttpError(400, `"${file.originalname}" does not look like a valid ${isVideo(file) ? 'video' : 'image'} file.`)
      }
    } finally {
      await handle.close()
    }
  }
}

export async function discardFiles(files) {
  // Retries: on Windows a file can stay locked for a moment after it was read.
  await Promise.all(
    files.map((f) =>
      fs.rm(f.path, { force: true, maxRetries: 5, retryDelay: 100 }).catch((err) => {
        console.warn(`Could not delete temporary upload ${path.basename(f.path)}: ${err.message}`)
      }),
    ),
  )
}

/** Files multer stored for this request, whether from .single() or .array(). */
export function requestFiles(req) {
  if (req.file) return [req.file]
  return Array.isArray(req.files) ? req.files : []
}

async function moveFile(from, to) {
  try {
    await fs.rename(from, to)
  } catch (err) {
    if (err.code !== 'EXDEV') throw err
    await fs.copyFile(from, to)
    await fs.rm(from, { force: true })
  }
}

/** Where new uploads go: "drive" when connected, else "mongodb" when set up, else "server". */
export async function uploadDestination() {
  if (await isDriveActive()) return 'drive'
  if (mongoPhotosEnabled()) return 'mongodb'
  return 'server'
}

/**
 * Put one verified upload in permanent storage and return its public src:
 * Google Drive ("/media/<id>.<ext>"), MongoDB ("/photos/<id>.<ext>") or this
 * server ("/uploads/<file>"), see uploadDestination().
 */
async function storeFile(file) {
  if (!isVideo(file)) await optimizeUpload(file) // shrink, turn upright, remove hidden details, save as WebP
  const destination = await uploadDestination()
  if (destination === 'server') return PUBLIC_PREFIX + file.filename

  let src, cachePath
  if (destination === 'drive') {
    const name = `${await uploadToDrive(file)}${extensionOf(file)}`
    src = MEDIA_PREFIX + name
    cachePath = path.join(CACHE_DIR, name)
  } else {
    const name = await uploadToMongo(file, extensionOf(file))
    src = PHOTO_PREFIX + name
    cachePath = path.join(PHOTO_CACHE_DIR, name)
  }
  // Keep the bytes as the local cache copy, so the first visitor doesn't wait for a download.
  await moveFile(file.path, cachePath).catch(() => fs.rm(file.path, { force: true }))
  return src
}

/**
 * Store several uploads (4 at a time), in order. Each stored src is remembered on
 * the request so cleanupOnError can remove it if saving to the database fails.
 */
export async function storeFiles(req, files) {
  req.storedSrcs ??= []
  const srcs = new Array(files.length)
  let next = 0
  let failure = null
  const worker = async () => {
    while (next < files.length && !failure) {
      const i = next++
      try {
        srcs[i] = await storeFile(files[i])
        req.storedSrcs.push(srcs[i])
      } catch (err) {
        failure ??= err
      }
    }
  }
  // Wait for photos already being processed before reporting a failure,
  // so the clean-up doesn't remove files that are still in use.
  await Promise.all(Array.from({ length: Math.min(4, files.length) }, worker))
  if (failure) throw failure
  return srcs
}

export function isReferenced(src, db) {
  return Object.values(db.siteImages).some((s) => s.src === src || s.video === src) || db.gallery.some((g) => g.src === src)
}

/** Delete a stored image or video (server file, MongoDB photo or Drive file, plus cache) if nothing in the database uses it. */
export async function removeIfUnused(src, db) {
  if (typeof src !== 'string' || isReferenced(src, db)) return
  const name = path.basename(src)
  await removePhotoCopies(name)
  if (src.startsWith(PUBLIC_PREFIX)) {
    await fs.rm(path.join(config.uploadDir, name), { force: true }).catch((err) => {
      console.warn(`Could not delete old upload ${name}: ${err.message}`)
    })
  } else if (src.startsWith(MEDIA_PREFIX) && MEDIA_NAME.test(name)) {
    await trashDriveFile(name.replace(/\.[a-z]+$/, '')).catch((err) => {
      console.warn(`Could not move ${name} to the Google Drive bin: ${err.message}`)
    })
    await fs.rm(path.join(CACHE_DIR, name), { force: true })
  } else if (src.startsWith(PHOTO_PREFIX) && PHOTO_NAME.test(name)) {
    await deleteFromMongo(name).catch((err) => {
      console.warn(`Could not delete photo ${name} from MongoDB: ${err.message}`)
    })
  }
}

/** Run a handler; if it fails, remove whatever it uploaded or stored. */
export function cleanupOnError(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res, next)
    } catch (err) {
      await discardFiles(requestFiles(req))
      if (req.storedSrcs?.length) {
        const db = await read()
        await Promise.all(req.storedSrcs.map((src) => removeIfUnused(src, db)))
      }
      throw err
    }
  }
}

/** GET /media/:name — an image stored in Google Drive, served from the local cache. */
export async function serveMedia(req, res) {
  const { name } = req.params
  if (!MEDIA_NAME.test(name)) throw new HttpError(404, 'Not found')
  const db = await read()
  if (!isReferenced(MEDIA_PREFIX + name, db)) throw new HttpError(404, 'Not found')
  const width = requestedWidth(req)
  await ensureCached(name)
  await sendPhoto(res, path.join(CACHE_DIR, name), width)
}

/** GET /photos/:name — an image stored in MongoDB, served from the local cache. */
export async function servePhoto(req, res) {
  const { name } = req.params
  if (!PHOTO_NAME.test(name) || !mongoPhotosEnabled()) throw new HttpError(404, 'Not found')
  const db = await read()
  if (!isReferenced(PHOTO_PREFIX + name, db)) throw new HttpError(404, 'Not found')
  const width = requestedWidth(req)
  if (!(await ensurePhotoCached(name))) throw new HttpError(404, 'Not found')
  await sendPhoto(res, path.join(PHOTO_CACHE_DIR, name), width)
}

/** GET /uploads/:name?w=… — a smaller copy of a photo kept on this server. Without ?w the file itself is sent by express.static. */
export async function serveUploadAtWidth(req, res, next) {
  const width = requestedWidth(req)
  if (!width) return next()
  const { name } = req.params
  if (!UPLOAD_NAME.test(name)) throw new HttpError(404, 'Not found')
  const original = path.join(config.uploadDir, name)
  try {
    await fs.access(original)
  } catch {
    throw new HttpError(404, 'Not found')
  }
  await sendPhoto(res, original, width)
}
