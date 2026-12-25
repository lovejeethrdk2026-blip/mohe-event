// Add, edit, reorder and delete the items of one list (social links, services, testimonials...).
import { useId, useMemo, useState } from 'react'
import {
  HiOutlineArrowDown,
  HiOutlineArrowUp,
  HiOutlinePencil,
  HiOutlinePlus,
  HiOutlineRefresh,
  HiOutlineTrash,
  HiStar,
} from 'react-icons/hi'
import { api } from '../lib/api.js'
import { useUnsaved } from '../lib/unsaved.js'
import { useToast } from './Toast.jsx'
import { Button } from './ui.jsx'
import FieldInput, { toFormValue } from './FieldInput.jsx'

const blankItem = (fields) =>
  Object.fromEntries(
    Object.entries(fields).map(([k, f]) => [
      k,
      f.type === 'select' ? f.options[0].value : f.type === 'rating' ? String(f.max) : '',
    ]),
  )

function display(field, value) {
  if (value === undefined || value === null || value === '') return ''
  if (field?.type === 'select') return field.options.find((o) => o.value === value)?.label ?? value
  return String(value)
}

export default function CollectionEditor({ name, def, items, onChange, call }) {
  const notify = useToast()
  const [editing, setEditing] = useState(null) // item id, 'new' or null
  const [busy, setBusy] = useState('')
  const noun = def.itemName

  const move = async (from, to) => {
    if (to < 0 || to >= items.length) return
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(name, next)
    try {
      onChange(name, await call(api.reorderItems, name, next.map((i) => i.id)))
    } catch {
      onChange(name, items)
    }
  }

  const remove = async (item) => {
    const title = display(def.fields[def.titleField], item[def.titleField]) || `this ${noun}`
    if (!confirm(`Delete “${title}”? This cannot be undone.`)) return
    setBusy(item.id)
    try {
      const res = await call(api.deleteItem, name, item.id)
      onChange(name, res.items)
      if (editing === item.id) setEditing(null)
      notify(`${noun.charAt(0).toUpperCase() + noun.slice(1)} deleted.`)
    } catch {
      /* shown */
    } finally {
      setBusy('')
    }
  }

  const resetAll = async () => {
    if (!confirm(`Replace all ${def.label.toLowerCase()} with the original list? Your changes to this list will be lost.`)) return
    setBusy('reset')
    try {
      onChange(name, await call(api.resetList, name))
      setEditing(null)
      notify(`${def.label} restored.`)
    } catch {
      /* shown */
    } finally {
      setBusy('')
    }
  }

  const full = items.length >= def.max

  return (
    <section className="border border-gold/15 bg-ink2/60">
      <div className="px-5 sm:px-6 pt-5 sm:pt-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl text-ivory">{def.label}</h2>
          {def.help && <p className="text-xs text-ivory/50 mt-1.5 leading-relaxed max-w-xl">{def.help}</p>}
        </div>
        <span className="text-[11px] uppercase tracking-[0.2em] text-gold mt-1">
          {items.length} / {def.max}
        </span>
      </div>

      <ol className="p-5 sm:p-6 flex flex-col gap-2">
        {items.length === 0 && editing !== 'new' && (
          <li className="text-sm text-ivory/45 border border-dashed border-gold/20 px-4 py-6 text-center">
            Nothing here yet. This part of the website is hidden until you add a {noun}.
          </li>
        )}
        {items.map((item, index) =>
          editing === item.id ? (
            <li key={item.id}>
              <ItemForm
                def={def}
                listName={name}
                initial={item}
                submitLabel="Save"
                onCancel={() => setEditing(null)}
                onSubmit={async (values) => {
                  const updated = await call(api.updateItem, name, item.id, values)
                  onChange(name, items.map((i) => (i.id === updated.id ? updated : i)))
                  setEditing(null)
                  notify(`${noun.charAt(0).toUpperCase() + noun.slice(1)} saved.`)
                }}
              />
            </li>
          ) : (
            <ItemRow
              key={item.id}
              def={def}
              item={item}
              index={index}
              total={items.length}
              disabled={Boolean(busy) || editing !== null}
              busy={busy === item.id}
              onEdit={() => setEditing(item.id)}
              onDelete={() => remove(item)}
              onMove={(to) => move(index, to)}
            />
          ),
        )}
        {editing === 'new' && (
          <li>
            <ItemForm
              def={def}
              listName={name}
              initial={null}
              submitLabel={`Add ${noun}`}
              onCancel={() => setEditing(null)}
              onSubmit={async (values) => {
                const res = await call(api.addItem, name, values)
                onChange(name, res.items)
                setEditing(null)
                notify(`${noun.charAt(0).toUpperCase() + noun.slice(1)} added.`)
              }}
            />
          </li>
        )}
      </ol>

      <div className="flex flex-wrap items-center gap-3 px-5 sm:px-6 py-4 border-t border-gold/10">
        <Button
          variant="gold"
          onClick={() => setEditing('new')}
          disabled={full || editing !== null || Boolean(busy)}
          title={full ? `You can have at most ${def.max}` : undefined}
        >
          <HiOutlinePlus className="text-sm" aria-hidden />
          Add {noun}
        </Button>
        <Button
          variant="ghost"
          onClick={resetAll}
          busy={busy === 'reset'}
          disabled={Boolean(busy) || editing !== null}
          className="ml-auto"
          title="Put back the original list"
        >
          <HiOutlineRefresh className="text-sm" aria-hidden />
          Reset list
        </Button>
      </div>
    </section>
  )
}

function ItemRow({ def, item, index, total, disabled, busy, onEdit, onDelete, onMove }) {
  const titleField = def.fields[def.titleField]
  const subtitleField = def.fields[def.subtitleField]
  const title = display(titleField, item[def.titleField])
  const subtitle = display(subtitleField, item[def.subtitleField])
  const hiddenSocial = def.fields.url && !item.url

  return (
    <li className={`flex items-center gap-3 border border-gold/10 bg-ink/60 px-3 py-2.5 ${busy ? 'opacity-50' : ''}`}>
      <span className="w-7 h-7 shrink-0 flex items-center justify-center border border-gold/30 text-gold text-xs">
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ivory truncate flex items-center gap-2">
          {title || <span className="text-ivory/40">Untitled</span>}
          {item.rating !== undefined && (
            <span className="flex text-gold text-xs" aria-label={`${item.rating} stars`}>
              {Array.from({ length: item.rating }, (_, i) => (
                <HiStar key={i} />
              ))}
            </span>
          )}
          {item.suffix !== undefined && item.value !== undefined && (
            <span className="text-gold font-display">
              {item.value}
              {item.suffix}
            </span>
          )}
        </p>
        {hiddenSocial ? (
          <p className="text-xs text-champagne/70">No link yet — hidden on the website</p>
        ) : (
          subtitle &&
          def.subtitleField !== 'value' && <p className="text-xs text-ivory/45 truncate">{subtitle}</p>
        )}
      </div>
      <div className="flex items-center shrink-0">
        <IconButton label="Move up" onClick={() => onMove(index - 1)} disabled={disabled || index === 0}>
          <HiOutlineArrowUp />
        </IconButton>
        <IconButton label="Move down" onClick={() => onMove(index + 1)} disabled={disabled || index === total - 1}>
          <HiOutlineArrowDown />
        </IconButton>
        <IconButton label="Edit" onClick={onEdit} disabled={disabled}>
          <HiOutlinePencil />
        </IconButton>
        <IconButton label="Delete" onClick={onDelete} disabled={disabled} danger>
          <HiOutlineTrash />
        </IconButton>
      </div>
    </li>
  )
}

function ItemForm({ def, listName, initial, submitLabel, onSubmit, onCancel }) {
  const id = useId()
  const start = useMemo(
    () =>
      initial
        ? Object.fromEntries(Object.keys(def.fields).map((k) => [k, toFormValue(initial[k])]))
        : blankItem(def.fields),
    [def.fields, initial],
  )
  const [draft, setDraft] = useState(start)
  const [busy, setBusy] = useState(false)
  const dirty = Object.keys(def.fields).some((k) => draft[k] !== start[k])
  useUnsaved(`item:${listName}:${initial?.id ?? 'new'}`, dirty)

  const submit = async (e) => {
    e.preventDefault()
    const missing = Object.entries(def.fields).find(([k, f]) => f.required && !draft[k].trim())
    if (missing) {
      document.getElementById(`${id}-${missing[0]}`)?.focus()
      return
    }
    setBusy(true)
    try {
      // Only send what changed when editing; everything when adding.
      const values = initial
        ? Object.fromEntries(Object.keys(def.fields).filter((k) => draft[k] !== start[k]).map((k) => [k, draft[k]]))
        : draft
      await onSubmit(values)
    } catch {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="border border-gold/50 bg-ink p-4 sm:p-5 flex flex-col gap-4 shadow-gold-sm">
      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(def.fields).map(([key, field]) => (
          <div key={key} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
            <FieldInput
              id={`${id}-${key}`}
              field={field}
              value={draft[key]}
              onChange={(v) => setDraft((d) => ({ ...d, [key]: v }))}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        <Button type="submit" variant="gold" busy={busy} disabled={initial ? !dirty : false}>
          {submitLabel}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function IconButton({ label, danger, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={`w-8 h-8 flex items-center justify-center text-base border border-transparent transition-colors disabled:opacity-25 disabled:pointer-events-none gold-ring ${
        danger ? 'text-red-300/80 hover:text-red-200 hover:border-red-400/40' : 'text-ivory/60 hover:text-gold hover:border-gold/30'
      }`}
    >
      {children}
    </button>
  )
}
