// Editable website text: settings groups (contact details, hero, headings...)
// and lists (social links, services, testimonials...). See content-schema.js.
import { Router } from 'express'
import { mutate, newId } from '../lib/db.js'
import { requireAdmin } from '../lib/auth.js'
import { HttpError } from '../lib/errors.js'
import { validateFields } from '../lib/validate.js'
import { PAGES, SETTINGS, COLLECTIONS } from '../content-schema.js'
import { DEFAULT_SETTINGS, DEFAULT_COLLECTIONS } from '../defaults.js'
import { config } from '../config.js'

const router = Router()

function settingsGroup(key) {
  if (!Object.hasOwn(SETTINGS, key)) throw new HttpError(404, 'Unknown settings group.')
  return SETTINGS[key]
}

function collectionDef(name) {
  if (!Object.hasOwn(COLLECTIONS, name)) throw new HttpError(404, 'Unknown list.')
  return COLLECTIONS[name]
}

// Form definitions for the admin app.
router.get('/schema', requireAdmin, (req, res) => {
  res.json({ pages: PAGES, settings: SETTINGS, collections: COLLECTIONS, limits: { videoMb: config.maxVideoMb } })
})

// ----- settings groups -----

router.put('/settings/:group', requireAdmin, async (req, res) => {
  const { group } = req.params
  const values = validateFields(settingsGroup(group).fields, req.body, { partial: true })
  const saved = await mutate((db) => {
    db.settings[group] = { ...db.settings[group], ...values }
    return db.settings[group]
  })
  res.json(saved)
})

router.post('/settings/:group/reset', requireAdmin, async (req, res) => {
  const { group } = req.params
  settingsGroup(group)
  const saved = await mutate((db) => {
    db.settings[group] = { ...DEFAULT_SETTINGS[group] }
    return db.settings[group]
  })
  res.json(saved)
})

// ----- lists -----

router.post('/collections/:name', requireAdmin, async (req, res) => {
  const { name } = req.params
  const def = collectionDef(name)
  const values = validateFields(def.fields, req.body)
  const item = { id: newId(), ...values }
  const items = await mutate((db) => {
    if (db.collections[name].length >= def.max) {
      throw new HttpError(400, `You can have at most ${def.max} ${def.itemName}s.`)
    }
    db.collections[name].push(item)
    return db.collections[name]
  })
  res.status(201).json({ item, items })
})

router.put('/collections/:name/order', requireAdmin, async (req, res) => {
  const { name } = req.params
  collectionDef(name)
  const ids = req.body?.ids
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) throw new HttpError(400, 'Expected { ids: [...] }.')
  const items = await mutate((db) => {
    const byId = new Map(db.collections[name].map((i) => [i.id, i]))
    if (ids.length !== byId.size || new Set(ids).size !== ids.length || !ids.every((id) => byId.has(id))) {
      throw new HttpError(409, 'This list changed since you loaded it. Reload and try again.')
    }
    db.collections[name] = ids.map((id) => byId.get(id))
    return db.collections[name]
  })
  res.json(items)
})

router.post('/collections/:name/reset', requireAdmin, async (req, res) => {
  const { name } = req.params
  collectionDef(name)
  const items = await mutate((db) => {
    db.collections[name] = DEFAULT_COLLECTIONS[name].map((item) => ({ id: newId(), ...item }))
    return db.collections[name]
  })
  res.json(items)
})

router.patch('/collections/:name/:id', requireAdmin, async (req, res) => {
  const { name, id } = req.params
  const values = validateFields(collectionDef(name).fields, req.body, { partial: true })
  const item = await mutate((db) => {
    const item = db.collections[name].find((i) => i.id === id)
    if (!item) throw new HttpError(404, 'That item no longer exists.')
    Object.assign(item, values)
    return item
  })
  res.json(item)
})

router.delete('/collections/:name/:id', requireAdmin, async (req, res) => {
  const { name, id } = req.params
  collectionDef(name)
  const items = await mutate((db) => {
    const index = db.collections[name].findIndex((i) => i.id === id)
    if (index === -1) throw new HttpError(404, 'That item no longer exists.')
    db.collections[name].splice(index, 1)
    return db.collections[name]
  })
  res.json({ ok: true, items })
})

export default router
