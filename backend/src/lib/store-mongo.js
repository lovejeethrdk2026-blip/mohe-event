// Stores the site data in MongoDB. Used when MONGODB_URI is set.
//
// Everything (site images, gallery, text, lists, Drive connection) is one
// document { _id: "site" } in the "site" collection. It is small, and keeping
// it together makes every save all-or-nothing. Each save bumps `version` and
// only succeeds if nobody else saved in between, so several copies of the
// server can share one database without overwriting each other's changes.
import { MongoClient } from 'mongodb'
import { config } from '../config.js'
import { readDbFile, DB_FILE } from './store-file.js'

const DOC_ID = 'site'
const COLLECTION = 'site'
const DEFAULT_DB_NAME = 'mohe_events'

/** Database name from the URI path (mongodb://host/<name>?...), if any. */
export function dbNameFromUri(uri) {
  const m = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/i)
  return m ? decodeURIComponent(m[1]) : ''
}

/** The URI with its password hidden, for logs. */
export function redactUri(uri) {
  return uri.replace(/^(mongodb(?:\+srv)?:\/\/)[^@/]*@/i, '$1***@')
}

let client = null
let database = null
let collection = null

/** The connected MongoDB database (for photo storage). */
export function mongoDatabase() {
  if (!database) throw new Error('MongoDB is not connected.')
  return database
}

function toRecord(doc) {
  const { _id, version, savedAt, ...db } = doc
  return { db, version: Number(version) || 0 }
}

export const mongoStore = {
  shared: true,
  label: 'MongoDB',

  async open() {
    const name = config.mongoDb || dbNameFromUri(config.mongoUri) || DEFAULT_DB_NAME
    client = new MongoClient(config.mongoUri, {
      appName: 'mohe-events',
      serverSelectionTimeoutMS: 10_000,
      ignoreUndefined: true, // same as JSON: drop undefined fields instead of storing null
    })
    try {
      await client.connect()
      database = client.db(name)
      collection = database.collection(COLLECTION)
      await collection.findOne({ _id: DOC_ID }, { projection: { _id: 1 } }) // checks access rights too
    } catch (err) {
      await client.close().catch(() => {})
      throw new Error(`Could not connect to MongoDB at ${redactUri(config.mongoUri)}: ${err.message}`)
    }
    this.label = `MongoDB (database "${name}", collection "${COLLECTION}")`
  },

  async load() {
    const doc = await collection.findOne({ _id: DOC_ID })
    return doc ? toRecord(doc) : null
  },

  /** First save. Returns null if another server created the document first. */
  async create(db) {
    try {
      await collection.insertOne({ _id: DOC_ID, ...db, version: 1, savedAt: new Date() })
      return 1
    } catch (err) {
      if (err.code === 11000) return null
      throw err
    }
  },

  /** Returns the new version, or null if someone else saved since `version`. */
  async save(db, version) {
    const result = await collection.replaceOne(
      { _id: DOC_ID, version },
      { ...db, version: version + 1, savedAt: new Date() },
    )
    return result.matchedCount === 1 ? version + 1 : null
  },

  /** Data to start with on an empty database: the existing data/db.json, if there is one. */
  async initialData() {
    const db = await readDbFile()
    if (db) console.log(`MongoDB is empty: copying the existing content from ${DB_FILE}`)
    return db
  },

  async close() {
    await client?.close()
  },
}
