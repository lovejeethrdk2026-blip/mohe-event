import { useEffect, useId, useRef, useState } from 'react'
import { HiOutlineUpload, HiOutlineRefresh, HiOutlineTrash, HiOutlineVideoCamera } from 'react-icons/hi'
import { api, resolveSrc, storageOf } from '../lib/api.js'
import { useToast } from './Toast.jsx'
import { ACCEPT, VIDEO_ACCEPT, Button, Field, inputClass, isHttpUrl, useObjectUrl } from './ui.jsx'

const ORDER = ['hero', 'about', 'testimonials']
const ASPECT = { hero: 'aspect-[16/9]', about: 'aspect-[4/5]', testimonials: 'aspect-[16/9]' }

export default function SiteImagesPanel({ siteImages, onSaved, call, videoMaxMb }) {
  const slots = Object.values(siteImages).sort(
    (a, b) => (ORDER.indexOf(a.key) + 1 || 99) - (ORDER.indexOf(b.key) + 1 || 99),
  )

  return (
    <section className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl text-ivory">Site Images</h1>
        <p className="text-ivory/55 mt-2 max-w-2xl text-sm leading-relaxed">
          The fixed photos used across the homepage. Upload a new photo or paste an image link, then save. Changes
          appear on the website the next time a visitor loads the page.
        </p>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        {slots.map((slot) => (
          <SiteImageCard key={slot.key} slot={slot} onSaved={onSaved} call={call} videoMaxMb={videoMaxMb} />
        ))}
      </div>
    </section>
  )
}

function SiteImageCard({ slot, onSaved, call, videoMaxMb }) {
  const notify = useToast()
  const id = useId()
  const fileInput = useRef(null)
  const [file, setFile] = useState(null)
  const [url, setUrl] = useState('')
  const [alt, setAlt] = useState(slot.alt)
  const [busy, setBusy] = useState('')
  const filePreview = useObjectUrl(file)

  useEffect(() => setAlt(slot.alt), [slot.alt])

  const urlValid = !url.trim() || isHttpUrl(url)
  const preview = filePreview || (url.trim() && urlValid ? url.trim() : resolveSrc(slot.src))
  const dirty = Boolean(file || url.trim() || alt !== slot.alt)
  const storage = storageOf(slot.src)
  const isUpload = storage !== 'link'

  const pickFile = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setFile(f)
    setUrl('')
  }

  const cancel = () => {
    setFile(null)
    setUrl('')
    setAlt(slot.alt)
  }

  const save = async () => {
    if (!urlValid) return notify('Enter a full image link starting with https://', 'error')
    setBusy('save')
    try {
      const updated = await call(api.updateSiteImage, slot.key, {
        image: file || undefined,
        url: !file && url.trim() ? url.trim() : undefined,
        alt,
      })
      onSaved(updated)
      setFile(null)
      setUrl('')
      notify(`${slot.label} updated.`)
    } catch {
      /* call() already showed the error */
    } finally {
      setBusy('')
    }
  }

  const reset = async () => {
    const warning = isUpload ? ' The photo you uploaded will be deleted.' : ''
    if (!confirm(`Restore the original ${slot.label.toLowerCase()}?${warning}`)) return
    setBusy('reset')
    try {
      const updated = await call(api.resetSiteImage, slot.key)
      onSaved(updated)
      cancel()
      notify(`${slot.label} restored to default.`)
    } catch {
      /* shown */
    } finally {
      setBusy('')
    }
  }

  return (
    <article className="border border-gold/15 bg-ink2/60 flex flex-col">
      <div className={`relative ${ASPECT[slot.key] || 'aspect-video'} max-h-[420px] w-full overflow-hidden bg-ink`}>
        {preview ? (
          <img src={preview} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-ivory/30 text-sm">No image</div>
        )}
        <span className="absolute top-3 left-3 text-[10px] uppercase tracking-[0.2em] bg-ink/80 border border-gold/30 px-2 py-1 text-gold">
          {file || url.trim()
            ? 'Preview — not saved'
            : storage === 'drive'
              ? 'In Google Drive'
              : storage === 'mongodb' || storage === 'server'
                ? 'Uploaded photo'
                : 'Linked image'}
        </span>
      </div>

      <div className="p-5 sm:p-6 flex flex-col gap-5 flex-1">
        <div>
          <h2 className="text-xl text-ivory">{slot.label}</h2>
          {slot.description && <p className="text-xs text-ivory/50 mt-1.5 leading-relaxed">{slot.description}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input ref={fileInput} type="file" accept={ACCEPT} className="sr-only" onChange={pickFile} tabIndex={-1} />
          <Button onClick={() => fileInput.current?.click()} disabled={Boolean(busy)}>
            <HiOutlineUpload className="text-sm" aria-hidden />
            {file ? 'Choose another' : 'Upload photo'}
          </Button>
          {file && <span className="text-xs text-ivory/60 truncate max-w-[16rem]">{file.name}</span>}
        </div>

        <Field label="Or image link" htmlFor={`${id}-url`} hint={!urlValid ? 'Must start with https://' : undefined}>
          <input
            id={`${id}-url`}
            type="url"
            inputMode="url"
            placeholder="https://…"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              if (e.target.value) setFile(null)
            }}
            className={`${inputClass} ${!urlValid ? 'border-red-400/60' : ''}`}
          />
        </Field>

        <Field
          label="Description (alt text)"
          htmlFor={`${id}-alt`}
          hint="Describes the photo for screen readers and search engines."
        >
          <input
            id={`${id}-alt`}
            value={alt}
            maxLength={300}
            onChange={(e) => setAlt(e.target.value)}
            className={inputClass}
          />
        </Field>

        {slot.videoAllowed && (
          <VideoField slot={slot} onSaved={onSaved} call={call} maxMb={videoMaxMb} disabled={Boolean(busy)} />
        )}

        <div className="flex flex-wrap items-center gap-3 mt-auto pt-2">
          <Button variant="gold" onClick={save} busy={busy === 'save'} disabled={!dirty || Boolean(busy)}>
            Save changes
          </Button>
          {dirty && (
            <Button variant="ghost" onClick={cancel} disabled={Boolean(busy)}>
              Cancel
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={reset}
            busy={busy === 'reset'}
            disabled={Boolean(busy)}
            className="ml-auto"
            title="Restore the original image"
          >
            <HiOutlineRefresh className="text-sm" aria-hidden />
            Reset
          </Button>
        </div>
      </div>
    </article>
  )
}

/** Background video of a slot. Uploading or removing takes effect at once (no "Save changes"). */
function VideoField({ slot, onSaved, call, maxMb, disabled }) {
  const notify = useToast()
  const fileInput = useRef(null)
  const [busy, setBusy] = useState('')

  const pickFile = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!VIDEO_ACCEPT.split(',').includes(f.type)) return notify('Choose an MP4 or WebM video.', 'error')
    if (maxMb && f.size > maxMb * 1024 * 1024) {
      return notify(`That video is ${Math.ceil(f.size / 1024 / 1024)} MB. The limit is ${maxMb} MB.`, 'error')
    }
    setBusy('upload')
    try {
      onSaved(await call(api.setSiteVideo, slot.key, f))
      notify('Background video saved. It now plays on the website.')
    } catch {
      /* call() already showed the error */
    } finally {
      setBusy('')
    }
  }

  const remove = async () => {
    if (!confirm('Remove the background video? The website will show the photo instead.')) return
    setBusy('remove')
    try {
      onSaved(await call(api.removeSiteVideo, slot.key))
      notify('Background video removed.')
    } catch {
      /* shown */
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-gold/15 pt-5">
      <div>
        <h3 className="text-[11px] uppercase tracking-[0.2em] text-ivory/55">Background video (optional)</h3>
        <p className="text-xs text-ivory/40 mt-1.5 leading-relaxed">
          Plays silently on a loop over the photo. The photo still shows while the video loads, and on devices that
          don't play it. MP4 or WebM{maxMb ? `, up to ${maxMb} MB` : ''}; a short landscape clip (10–20 seconds) under
          10 MB keeps the page fast.
        </p>
      </div>

      {slot.video && (
        <video
          key={slot.video}
          src={resolveSrc(slot.video)}
          controls
          muted
          playsInline
          preload="metadata"
          className="w-full max-h-56 bg-ink border border-gold/15"
        />
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input ref={fileInput} type="file" accept={VIDEO_ACCEPT} className="sr-only" onChange={pickFile} tabIndex={-1} />
        <Button onClick={() => fileInput.current?.click()} busy={busy === 'upload'} disabled={disabled || Boolean(busy)}>
          {busy !== 'upload' && <HiOutlineVideoCamera className="text-sm" aria-hidden />}
          {busy === 'upload' ? 'Uploading…' : slot.video ? 'Replace video' : 'Upload video'}
        </Button>
        {slot.video && (
          <Button variant="ghost" onClick={remove} busy={busy === 'remove'} disabled={disabled || Boolean(busy)}>
            <HiOutlineTrash className="text-sm" aria-hidden />
            Remove video
          </Button>
        )}
      </div>
    </div>
  )
}
