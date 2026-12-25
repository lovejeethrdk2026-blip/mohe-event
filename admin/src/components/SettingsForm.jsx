// Edit one settings group (e.g. contact details, hero text).
import { useEffect, useId, useMemo, useState } from 'react'
import { HiOutlineRefresh } from 'react-icons/hi'
import { api } from '../lib/api.js'
import { useUnsaved } from '../lib/unsaved.js'
import { useToast } from './Toast.jsx'
import { Button } from './ui.jsx'
import FieldInput, { toFormValue } from './FieldInput.jsx'

const toDraft = (fields, values) =>
  Object.fromEntries(Object.keys(fields).map((k) => [k, toFormValue(values?.[k])]))

export default function SettingsForm({ groupKey, group, values, onSaved, call, showTitle = true }) {
  const notify = useToast()
  const id = useId()
  const saved = useMemo(() => toDraft(group.fields, values), [group.fields, values])
  const [draft, setDraft] = useState(saved)
  const [busy, setBusy] = useState('')

  useEffect(() => setDraft(saved), [saved])

  const changed = Object.keys(group.fields).filter((k) => draft[k] !== saved[k])
  const dirty = changed.length > 0
  useUnsaved(`settings:${groupKey}`, dirty)

  const missing = Object.entries(group.fields).find(([k, f]) => f.required && !draft[k].trim())

  const save = async (e) => {
    e.preventDefault()
    if (missing) return notify(`${missing[1].label} is required.`, 'error')
    setBusy('save')
    try {
      const result = await call(api.saveSettings, groupKey, Object.fromEntries(changed.map((k) => [k, draft[k]])))
      onSaved(groupKey, result)
      notify(`${group.label} saved.`)
    } catch {
      /* call() showed the error */
    } finally {
      setBusy('')
    }
  }

  const reset = async () => {
    if (!confirm(`Put back the original text for “${group.label}”? Your edits here will be replaced.`)) return
    setBusy('reset')
    try {
      onSaved(groupKey, await call(api.resetSettings, groupKey))
      notify(`${group.label} restored.`)
    } catch {
      /* shown */
    } finally {
      setBusy('')
    }
  }

  return (
    <form onSubmit={save} className="border border-gold/15 bg-ink2/60" noValidate>
      {(showTitle || group.help) && (
        <div className="px-5 sm:px-6 pt-5 sm:pt-6">
          {showTitle && <h2 className="text-xl text-ivory">{group.label}</h2>}
          {group.help && <p className={`text-xs text-ivory/50 leading-relaxed ${showTitle ? 'mt-1.5' : ''}`}>{group.help}</p>}
        </div>
      )}

      <div className="p-5 sm:p-6 grid gap-5 md:grid-cols-2">
        {Object.entries(group.fields).map(([key, field]) => (
          <div key={key} className={field.type === 'textarea' || field.type === 'mapEmbed' ? 'md:col-span-2' : ''}>
            <FieldInput
              id={`${id}-${key}`}
              field={field}
              value={draft[key]}
              onChange={(v) => setDraft((d) => ({ ...d, [key]: v }))}
            />
          </div>
        ))}
      </div>

      <div
        className={`flex flex-wrap items-center gap-3 px-5 sm:px-6 py-4 border-t border-gold/10 ${
          dirty ? 'sticky bottom-0 bg-ink2/95 backdrop-blur z-10' : ''
        }`}
      >
        <Button type="submit" variant="gold" busy={busy === 'save'} disabled={!dirty || Boolean(busy)}>
          Save changes
        </Button>
        {dirty && (
          <>
            <Button variant="ghost" type="button" onClick={() => setDraft(saved)} disabled={Boolean(busy)}>
              Cancel
            </Button>
            <span className="text-xs text-champagne/80">Unsaved changes</span>
          </>
        )}
        <Button
          variant="ghost"
          type="button"
          onClick={reset}
          busy={busy === 'reset'}
          disabled={Boolean(busy)}
          className="ml-auto"
          title="Put back the original text"
        >
          <HiOutlineRefresh className="text-sm" aria-hidden />
          Reset
        </Button>
      </div>
    </form>
  )
}
