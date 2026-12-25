// Photo processing with sharp:
//  - optimizeUpload(): every uploaded photo is turned upright, shrunk to at most
//    2400px on its longest side and saved as WebP. Hidden details (camera data,
//    GPS location) are not copied over. GIFs are kept as they are (they may be animated).
//  - sendPhotoAtWidth(): smaller copies (?w=480 …) made on first request and kept
//    on disk, so phones and gallery thumbnails download less.
import { promises as fs, mkdirSync } from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import sharp from 'sharp'
import { config } from '../config.js'
import { HttpError } from './errors.js'

export const MAX_SIDE = 2400
const UPLOAD_QUALITY = 82
const COPY_QUALITY = 78
/** Widths the website asks for (see frontend/src/lib/api.js photoSrcSet). Others are refused. */
export const PHOTO_WIDTHS = [480, 800, 960, 1200, 1280, 1600, 2000]
export const SIZES_DIR = path.join(config.dataDir, 'photo-sizes')

sharp.cache(false) // memory matters more than speed here: each photo is processed once

// Refuse "decompression bombs": small files that unpack into enormous images.
const INPUT = { limitInputPixels: 100_000_000, failOn: 'error' }

const tempName = (dir) => path.join(dir, `.tmp-${randomBytes(8).toString('hex')}.webp`)

/**
 * Shrink and clean one upload in place (multer file object). Afterwards the file
 * is a WebP: path, filename, mimetype and size are updated to match.
 */
export async function optimizeUpload(file) {
  if (file.mimetype === 'image/gif') return
  const dir = path.dirname(file.path)
  const temp = tempName(dir)
  let info
  try {
    info = await sharp(file.path, INPUT)
      .rotate() // apply the camera's orientation, so the photo isn't shown sideways
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: UPLOAD_QUALITY, effort: 4 })
      .toFile(temp)
  } catch {
    await fs.rm(temp, { force: true })
    throw new HttpError(400, `"${file.originalname}" could not be read as an image.`)
  }
  const filename = file.filename.replace(/\.[a-z]+$/i, '') + '.webp'
  const finalPath = path.join(dir, filename)
  await fs.rm(file.path, { force: true })
  await fs.rename(temp, finalPath)
  Object.assign(file, { path: finalPath, filename, mimetype: 'image/webp', size: info.size, width: info.width, height: info.height })
}

/** The ?w= value of a request when it asks for a smaller copy; null for the photo itself. */
export function requestedWidth(req) {
  if (req.query.w === undefined) return null
  const width = Number(req.query.w)
  if (!PHOTO_WIDTHS.includes(width)) {
    throw new HttpError(400, `Photo width must be one of ${PHOTO_WIDTHS.join(', ')}.`)
  }
  return width
}

const making = new Map() // copies being made right now, so two visitors don't make the same one

/** Make (once) and return the path of `original` at `width`. GIFs and videos are returned unchanged. */
async function copyAtWidth(original, width) {
  if (/\.(gif|mp4|webm)$/i.test(original)) return original
  const dir = path.join(SIZES_DIR, String(width))
  const target = path.join(dir, `${path.basename(original).replace(/\.[a-z]+$/i, '')}.webp`)
  try {
    await fs.access(target)
    return target
  } catch {
    // not made yet
  }
  if (!making.has(target)) {
    const job = (async () => {
      mkdirSync(dir, { recursive: true })
      const temp = tempName(dir)
      try {
        await sharp(original, INPUT)
          .rotate()
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: COPY_QUALITY, effort: 4 })
          .toFile(temp)
        await fs.rename(temp, target)
      } catch (err) {
        await fs.rm(temp, { force: true })
        throw err
      }
      return target
    })().finally(() => making.delete(target))
    making.set(target, job)
  }
  return making.get(target)
}

/** Send `original` (a file on disk) at the requested width, or as it is when no width was asked for. */
export async function sendPhoto(res, original, width) {
  res.set('Cross-Origin-Resource-Policy', 'cross-origin')
  const file = width ? await copyAtWidth(original, width) : original
  res.sendFile(path.basename(file), { root: path.dirname(file), maxAge: '365d', immutable: true })
}

/** Remove the smaller copies of a deleted photo. */
export async function removePhotoCopies(name) {
  const base = name.replace(/\.[a-z]+$/i, '')
  await Promise.all(PHOTO_WIDTHS.map((w) => fs.rm(path.join(SIZES_DIR, String(w), `${base}.webp`), { force: true })))
}
