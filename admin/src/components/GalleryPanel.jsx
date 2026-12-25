import { useEffect, useId, useRef, useState } from 'react'
import {
  HiOutlineArrowUp,
  HiOutlineArrowDown,
  HiOutlineCloudUpload,
  HiOutlineLink,
  HiOutlineSwitchHorizontal,
  HiOutlineTrash,
  HiOutlineSelector,
  HiOutlineCloud,
} from 'react-icons/hi'
import { api, resolveSrc, storageOf } from '../lib/api.js'
import { useToast } from './Toast.jsx'
import { ACCEPT, Button, Field, inputClass, isHttpUrl, Spinner } from './ui.jsx'

const MAX_FILES = 20

export default function GalleryPanel({ gallery, setGallery, call }) {
  const notify = useToast()
  const [dragId, setDragId] = useState(null)
  const [overId, setOverId] = useState(null)

  const move = async (from, to) => {
    if (to < 0 || to >= gallery.length || from === to) return
    const previous = gallery
    const next = [...gallery]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    setGallery(next)
    try {
      await call(api.reorderGallery, next.map((g) => g.id))
    } catch {
      setGallery(previous)
    }
  }

  const onDrop = (targetId) => {
    const from = gallery.findIndex((g) => g.id === dragId)
    const to = gallery.findIndex((g) => g.id === targetId)
    setDragId(null)
    setOverId(null)
    if (from !== -1 && to !== -1) move(from, to)
  }

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl text-ivory">Gallery</h1>
          <p className="text-ivory/55 mt-2 max-w-2xl text-sm leading-relaxed">
            Photos shown in the &ldquo;Moments We&rsquo;ve Designed&rdquo; portfolio section, in this order. Drag a
            photo by its image to move it, or use the arrows.
          </p>
        </div>
        <p className="text-xs uppercase tracking-[0.2em] text-gold">
          {gallery.length} photo{gallery.length === 1 ? '' : 's'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <UploadZone call={call} onAdded={(g, count) => { setGallery(g); notify(`${count} photo${count === 1 ? '' : 's'} added.`) }} />
        <AddByUrl call={call} onAdded={(g) => { setGallery(g); notify('Photo added.') }} />
      </div>

      {gallery.length === 0 ? (
        <p className="text-center text-ivory/50 py-16 border border-dashed border-gold/20">
          The gallery is empty. Upload photos above to show them on the website.
        </p>
      ) : (
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {gallery.map((item, index) => (
            <GalleryCard
              key={item.id}
              item={item}
              index={index}
              total={gallery.length}
              call={call}
              isDragging={dragId === item.id}
              isDropTarget={overId === item.id && dragId !== item.id}
              onDragStart={() => setDragId(item.id)}
              onDragEnd={() => {
                setDragId(null)
                setOverId(null)
              }}
              onDragOver={() => dragId && setOverId(item.id)}
              onDrop={() => onDrop(item.id)}
              onMove={(to) => move(index, to)}
              onUpdated={(updated) => setGallery((list) => list.map((g) => (g.id === updated.id ? updated : g)))}
              onDeleted={(next) => {
                setGallery(next)
                notify('Photo deleted.')
              }}
            />
          ))}
        </ol>
      )}
    </section>
  )
}

function UploadZone({ call, onAdded }) {
  const notify = useToast()
  const input = useRef(null)
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(0)

  const upload = async (fileList) => {
    const files = [...fileList].filter((f) => ACCEPT.split(',').includes(f.type))
    const skipped = fileList.length - files.length
    if (skipped) notify(`${skipped} file${skipped === 1 ? ' was' : 's were'} skipped — only JPG, PNG, WebP, AVIF or GIF.`, 'error')
    if (!files.length) return
    if (files.length > MAX_FILES) {
      notify(`Upload at most ${MAX_FILES} photos at a time.`, 'error')
      return
    }
    setBusy(files.length)
    try {
      const res = await call(api.addGalleryImages, { images: files })
      onAdded(res.gallery, res.items.length)
    } catch {
      /* shown */
    } finally {
      setBusy(0)
    }
  }

  return (
    <div
      onDragOver={(e) => {
        if (![...e.dataTransfer.types].includes('Files')) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return
        e.preventDefault()
        setOver(false)
        upload(e.dataTransfer.files)
      }}
      className={`relative flex flex-col items-center justify-center text-center gap-3 px-6 py-10 border border-dashed transition-colors ${
        over ? 'border-gold bg-gold/10' : 'border-gold/30 bg-ink2/50'
      }`}
    >
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const files = e.target.files
          if (files?.length) upload([...files])
          e.target.value = ''
        }}
      />
      {busy ? (
        <>
          <Spinner className="w-6 h-6 text-gold" />
          <p className="text-sm text-ivory/70">
            Uploading {busy} photo{busy === 1 ? '' : 's'}…
          </p>
        </>
      ) : (
        <>
          <HiOutlineCloudUpload className="text-4xl text-gold" aria-hidden />
          <p className="text-ivory">Drop photos here</p>
          <p className="text-xs text-ivory/45">JPG, PNG, WebP, AVIF or GIF · up to {MAX_FILES} at once</p>
          <Button variant="gold" onClick={() => input.current?.click()} className="mt-2">
            Choose photos
          </Button>
        </>
      )}
    </div>
  )
}

function AddByUrl({ call, onAdded }) {
  const id = useId()
  const [url, setUrl] = useState('')
  const [alt, setAlt] = useState('')
  const [busy, setBusy] = useState(false)
  const valid = isHttpUrl(url)

  const submit = async (e) => {
    e.preventDefault()
    if (!valid) return
    setBusy(true)
    try {
      const res = await call(api.addGalleryImages, { url: url.trim(), alt })
      onAdded(res.gallery)
      setUrl('')
      setAlt('')
    } catch {
      /* shown */
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="border border-gold/15 bg-ink2/50 p-6 flex flex-col gap-4">
      <div className="flex items-center gap-2 text-ivory">
        <HiOutlineLink className="text-gold" aria-hidden />
        <h2 className="text-lg">Add from a link</h2>
      </div>
      <Field label="Image link" htmlFor={`${id}-url`}>
        <input
          id={`${id}-url`}
          type="url"
          inputMode="url"
          placeholder="https://…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className={inputClass}
          required
        />
      </Field>
      <Field label="Description (alt text)" htmlFor={`${id}-alt`}>
        <input
          id={`${id}-alt`}
          value={alt}
          maxLength={300}
          onChange={(e) => setAlt(e.target.value)}
          placeholder="e.g. Floral mandap at sunset"
          className={inputClass}
        />
      </Field>
      <Button type="submit" busy={busy} disabled={!valid} className="self-start">
        Add photo
      </Button>
    </form>
  )
}

function GalleryCard({
  item,
  index,
  total,
  call,
  isDragging,
  isDropTarget,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  onMove,
  onUpdated,
  onDeleted,
}) {
  const notify = useToast()
  const id = useId()
  const replaceInput = useRef(null)
  const [alt, setAlt] = useState(item.alt)
  const [busy, setBusy] = useState('')

  useEffect(() => setAlt(item.alt), [item.alt])

  const altDirty = alt.trim() !== (item.alt || '')

  const update = async (fields, message, kind) => {
    setBusy(kind)
    try {
      const updated = await call(api.updateGalleryImage, item.id, fields)
      onUpdated(updated)
      if (message) notify(message)
    } catch {
      /* shown */
    } finally {
      setBusy('')
    }
  }

  const remove = async () => {
    if (!confirm('Delete this photo from the gallery? This cannot be undone.')) return
    setBusy('delete')
    try {
      const res = await call(api.deleteGalleryImage, item.id)
      onDeleted(res.gallery)
    } catch {
      setBusy('')
    }
  }

  return (
    <li
      onDragOver={(e) => {
        e.preventDefault()
        onDragOver()
      }}
      onDrop={(e) => {
        e.preventDefault()
        onDrop()
      }}
      className={`flex flex-col border bg-ink2/60 transition-all ${
        isDropTarget ? 'border-gold shadow-gold-sm' : 'border-gold/15'
      } ${isDragging ? 'opacity-40' : ''}`}
    >
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = 'move'
          e.dataTransfer.setData('text/plain', item.id)
          onDragStart()
        }}
        onDragEnd={onDragEnd}
        className={`group relative w-full overflow-hidden bg-ink cursor-grab active:cursor-grabbing ${
          item.tall ? 'aspect-[3/4]' : 'aspect-[4/3]'
        }`}
        title="Drag to reorder"
      >
        <img src={resolveSrc(item.src)} alt="" loading="lazy" draggable={false} className="w-full h-full object-cover" />
        <span className="absolute top-2 left-2 min-w-7 h-7 px-2 flex items-center justify-center bg-ink/85 border border-gold/40 text-gold text-xs">
          {index + 1}
        </span>
        {storageOf(item.src) === 'drive' && (
          <span
            className="absolute bottom-2 left-2 flex items-center gap-1 bg-ink/85 border border-gold/30 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.15em] text-gold"
            title="Stored in Google Drive"
          >
            <HiOutlineCloud aria-hidden /> Drive
          </span>
        )}
        <HiOutlineSelector
          className="absolute top-2 right-2 text-ivory/80 bg-ink/70 p-1 w-7 h-7 opacity-0 group-hover:opacity-100 transition-opacity"
          aria-hidden
        />
        {(busy === 'replace' || busy === 'delete') && (
          <div className="absolute inset-0 bg-ink/70 flex items-center justify-center text-gold">
            <Spinner className="w-6 h-6" />
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col gap-3 flex-1">
        <Field label="Description" htmlFor={`${id}-alt`}>
          <div className="flex gap-2">
            <input
              id={`${id}-alt`}
              value={alt}
              maxLength={300}
              placeholder="Describe this photo"
              onChange={(e) => setAlt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && altDirty && update({ alt }, 'Description saved.', 'alt')}
              className={`${inputClass} py-1.5 text-[13px]`}
            />
            {altDirty && (
              <Button
                variant="gold"
                className="px-3 py-1 shrink-0"
                busy={busy === 'alt'}
                onClick={() => update({ alt }, 'Description saved.', 'alt')}
              >
                Save
              </Button>
            )}
          </div>
        </Field>

        <label className="flex items-center gap-2 text-xs text-ivory/70 select-none cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(item.tall)}
            disabled={Boolean(busy)}
            onChange={(e) => update({ tall: e.target.checked }, null, 'tall')}
            className="accent-[#D4AF37] w-4 h-4"
          />
          Tall tile (spans two rows on the website)
        </label>

        <div className="flex items-center gap-1 mt-auto pt-2 border-t border-gold/10">
          <IconButton label="Move earlier" onClick={() => onMove(index - 1)} disabled={index === 0 || Boolean(busy)}>
            <HiOutlineArrowUp />
          </IconButton>
          <IconButton label="Move later" onClick={() => onMove(index + 1)} disabled={index === total - 1 || Boolean(busy)}>
            <HiOutlineArrowDown />
          </IconButton>
          <input
            ref={replaceInput}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) update({ image: f }, 'Photo replaced.', 'replace')
            }}
          />
          <IconButton label="Replace photo" onClick={() => replaceInput.current?.click()} disabled={Boolean(busy)}>
            <HiOutlineSwitchHorizontal />
          </IconButton>
          <IconButton label="Delete photo" onClick={remove} disabled={Boolean(busy)} danger className="ml-auto">
            <HiOutlineTrash />
          </IconButton>
        </div>
      </div>
    </li>
  )
}

function IconButton({ label, danger, className = '', children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={`w-9 h-9 flex items-center justify-center text-lg border border-transparent transition-colors disabled:opacity-30 disabled:pointer-events-none gold-ring ${
        danger ? 'text-red-300/80 hover:text-red-200 hover:border-red-400/40' : 'text-ivory/60 hover:text-gold hover:border-gold/30'
      } ${className}`}
    >
      {children}
    </button>
  )
}
