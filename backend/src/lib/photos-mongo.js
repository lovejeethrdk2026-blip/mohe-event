// Uploaded photos stored in MongoDB (GridFS bucket "photos": collections
// photos.files and photos.chunks). Used when MONGODB_URI is set and Google
// Drive is not connected. Served at /photos/<id>.<ext> through a local disk
// cache, so each photo is downloaded from MongoDB only once per server.
import { createReadStream, createWriteStream, mkdirSync, promises as fs } from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { pipeline } from 'node:stream/promises'
import { GridFSBucket, ObjectId } from 'mongodb'
import { config } from '../config.js'
import { mongoDatabase } from './store-mongo.js'

export const PHOTO_PREFIX = '/photos/'
export const PHOTO_NAME = /^[a-f0-9]{24}\.(jpg|png|webp|avif|gif|mp4|webm)$/
export const PHOTO_CACHE_DIR = path.join(config.dataDir, 'photo-cache')
const BUCKET = 'photos'

mkdirSync(PHOTO_CACHE_DIR, { recursive: true })

let bucket = null
function photos() {
  bucket ??= new GridFSBucket(mongoDatabase(), { bucketName: BUCKET })
  return bucket
}

export function mongoPhotosEnabled() {
  return Boolean(config.mongoUri)
}

const idOf = (name) => new ObjectId(name.slice(0, 24))

/** Save a verified upload in MongoDB. Returns its file name, e.g. "65f0…c3.jpg". */
export async function uploadToMongo(file, ext) {
  const id = new ObjectId()
  const name = `${id.toHexString()}${ext}`
  const stream = photos().openUploadStreamWithId(id, name, {
    metadata: { contentType: file.mimetype, size: file.size },
  })
  try {
    await pipeline(createReadStream(file.path), stream)
  } catch (err) {
    await photos().delete(id).catch(() => {})
    throw err
  }
  return name
}

/** Delete a photo from MongoDB and from the local cache. */
export async function deleteFromMongo(name) {
  try {
    await photos().delete(idOf(name))
  } catch (err) {
    if (!/FileNotFound|not found/i.test(err.message)) throw err
  }
  await fs.rm(path.join(PHOTO_CACHE_DIR, name), { force: true })
}

const downloads = new Map()

/**
 * Make sure a photo is in the local cache, downloading it from MongoDB if
 * needed. Resolves false if MongoDB doesn't have it.
 */
export function ensurePhotoCached(name) {
  if (!downloads.has(name)) {
    const dest = path.join(PHOTO_CACHE_DIR, name)
    const job = fs
      .access(dest)
      .then(() => true)
      .catch(async () => {
        const found = await photos().find({ _id: idOf(name) }, { limit: 1 }).hasNext()
        if (!found) return false
        const tmp = `${dest}.${randomBytes(4).toString('hex')}.tmp`
        try {
          await pipeline(photos().openDownloadStream(idOf(name)), createWriteStream(tmp))
          await fs.rename(tmp, dest)
        } catch (err) {
          await fs.rm(tmp, { force: true })
          throw err
        }
        return true
      })
      .finally(() => downloads.delete(name))
    downloads.set(name, job)
  }
  return downloads.get(name)
}

/** Number of photos and bytes used in MongoDB. */
export async function mongoPhotoUsage() {
  const [row] = await mongoDatabase()
    .collection(`${BUCKET}.files`)
    .aggregate([{ $group: { _id: null, files: { $sum: 1 }, bytes: { $sum: '$length' } } }])
    .toArray()
  return { files: row?.files ?? 0, bytes: row?.bytes ?? 0 }
}
