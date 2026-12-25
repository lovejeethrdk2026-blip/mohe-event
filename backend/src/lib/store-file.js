// Stores the site data in data/db.json. Used when MONGODB_URI is not set.
// Writes go to a temp file first and are then renamed over db.json, so a
// crash mid-write never leaves a half-written file behind.
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { config } from '../config.js'

export const DB_FILE = path.join(config.dataDir, 'db.json')

/** The data in db.json, or null if there is no file yet. */
export async function readDbFile() {
  try {
    return JSON.parse(await fs.readFile(DB_FILE, 'utf8'))
  } catch (err) {
    if (err.code === 'ENOENT') return null
    throw new Error(`Could not read ${DB_FILE}: ${err.message}. Fix or remove the file and restart.`)
  }
}

async function writeFileAtomic(file, data) {
  const tmp = `${file}.${process.pid}.tmp`
  await fs.writeFile(tmp, data)
  // On Windows a rename can briefly fail while antivirus/indexers hold the file.
  for (let attempt = 0; ; attempt++) {
    try {
      await fs.rename(tmp, file)
      return
    } catch (err) {
      if (attempt >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(err.code)) throw err
      await new Promise((r) => setTimeout(r, 50 * (attempt + 1)))
    }
  }
}

async function persist(db) {
  await fs.mkdir(config.dataDir, { recursive: true })
  await writeFileAtomic(DB_FILE, JSON.stringify(db, null, 2))
}

// Only this process writes the file, so there are no versions to compare.
export const fileStore = {
  shared: false,
  label: `file ${DB_FILE}`,
  async open() {},
  async load() {
    const db = await readDbFile()
    return db ? { db, version: 0 } : null
  },
  async create(db) {
    await persist(db)
    return 0
  },
  async save(db) {
    await persist(db)
    return 0
  },
  async close() {},
}
