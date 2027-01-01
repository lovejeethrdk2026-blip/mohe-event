// The site data: site images, gallery, text, lists and the Drive connection.
// Kept in MongoDB when MONGODB_URI is set, otherwise in data/db.json.
//
// read() gives a snapshot (do not change it). Every change goes through
// mutate(fn): fn edits a copy, and the copy is saved only if fn succeeds.
import { randomUUID } from 'node:crypto'
import { config } from '../config.js'
import { HttpError } from './errors.js'
import { fileStore } from './store-file.js'
import { scheduleSiteRebuild } from './site-rebuild.js'
import { DEFAULT_SITE_IMAGES, DEFAULT_GALLERY, DEFAULT_SETTINGS, DEFAULT_COLLECTIONS } from '../defaults.js'

let store = null
let ready = null
let current = null // { db, version } last loaded or saved
let loadedAt = 0
let fetching = null
let queue = Promise.resolve()

function seed() {
  const now = new Date().toISOString()
  return {
    siteImages: Object.fromEntries(
      Object.entries(DEFAULT_SITE_IMAGES).map(([key, slot]) => [key, { ...slot, updatedAt: now }]),
    ),
    gallery: DEFAULT_GALLERY.map((img) => ({ id: randomUUID(), ...img, createdAt: now })),
  }
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

/** The parts of the data the public website shows (everything except the Google connections). */
const publicPart = (db) => JSON.stringify([db.siteImages, db.gallery, db.settings, db.collections])

/**
 * Fill in anything added to the website since this data was created.
 * Returns true when something was added that must be saved (e.g. new list
 * items, so their ids stay the same across restarts).
 */
function normalize(db) {
  let changed = false
  for (const key of ['siteImages', 'settings', 'collections']) {
    if (!isObject(db[key])) {
      db[key] = {}
      changed = true
    }
  }
  if (!Array.isArray(db.gallery)) {
    db.gallery = []
    changed = true
  }
  db.drive ??= null // Google Drive connection (never sent to the public website)
  db.gmail ??= null // Gmail connection (never sent to the public website)

  for (const [group, defaults] of Object.entries(DEFAULT_SETTINGS)) {
    const saved = isObject(db.settings[group]) ? db.settings[group] : {}
    if (Object.keys(defaults).some((k) => !Object.hasOwn(saved, k))) changed = true
    db.settings[group] = { ...defaults, ...saved }
  }
  for (const [name, items] of Object.entries(DEFAULT_COLLECTIONS)) {
    if (!Array.isArray(db.collections[name])) {
      db.collections[name] = items.map((item) => ({ id: randomUUID(), ...item }))
      changed = true
    }
  }
  // Image slots: add new ones, and keep labels/descriptions in sync with the code.
  for (const [key, def] of Object.entries(DEFAULT_SITE_IMAGES)) {
    if (!db.siteImages[key]) {
      db.siteImages[key] = { ...def, updatedAt: new Date().toISOString() }
      changed = true
    } else {
      db.siteImages[key] = {
        ...db.siteImages[key],
        key,
        label: def.label,
        description: def.description,
        videoAllowed: def.videoAllowed,
      }
    }
  }
  return changed
}

async function open() {
  store = config.mongoUri ? (await import('./store-mongo.js')).mongoStore : fileStore
  await store.open()
}

function connect() {
  ready ??= open().catch((err) => {
    ready = null
    throw err
  })
  return ready
}

/** Load the latest data from the store, creating it on first start. */
async function fetchLatest() {
  for (let attempt = 0; attempt < 5; attempt++) {
    let record = await store.load()
    if (!record) {
      const db = (await store.initialData?.()) ?? seed()
      normalize(db)
      const version = await store.create(db)
      if (version === null) continue // another server created it first: load theirs
      record = { db, version }
    } else if (normalize(record.db)) {
      const version = await store.save(record.db, record.version)
      if (version === null) continue // changed meanwhile: load again
      record.version = version
    }
    // A save that finished while this was loading is newer: keep it.
    if (!current || record.version >= current.version) current = record
    loadedAt = Date.now()
    return current
  }
  throw new HttpError(503, 'The content store is busy. Try again in a moment.')
}

function latest() {
  fetching ??= fetchLatest().finally(() => {
    fetching = null
  })
  return fetching
}

/** Name of where the data is kept, for the startup message. */
export function storeLabel() {
  return store?.label ?? 'not connected'
}

/** Read-only snapshot of the site data. Do not change the result. */
export async function read() {
  await connect()
  await queue
  // With MongoDB another server may have saved changes: re-check every few seconds.
  const fresh = current && (!store.shared || Date.now() - loadedAt < config.mongoCacheMs)
  return fresh ? current.db : (await latest()).db
}

/**
 * Run `fn` against a copy of the site data and save it. If `fn` throws,
 * nothing is saved. Changes run one at a time, in order. If another server
 * saved at the same moment, `fn` runs again on the newer data.
 */
export function mutate(fn) {
  const run = queue.then(async () => {
    await connect()
    let base = current ?? (await latest())
    for (let attempt = 0; attempt < 5; attempt++) {
      const draft = structuredClone(base.db)
      const result = await fn(draft)
      const changed = publicPart(draft) !== publicPart(base.db)
      if (changed) draft.updatedAt = new Date().toISOString() // "last modified" in the sitemap
      const version = await store.save(draft, base.version)
      if (version !== null) {
        current = { db: draft, version }
        loadedAt = Date.now()
        if (changed) scheduleSiteRebuild()
        return result
      }
      base = await latest()
    }
    throw new HttpError(409, 'The content was changed somewhere else at the same moment. Reload and try again.')
  })
  queue = run.catch(() => {})
  return run
}

export async function closeDb() {
  await queue
  await store?.close()
}

export function newId() {
  return randomUUID()
}
