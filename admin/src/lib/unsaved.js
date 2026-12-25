// Tracks forms with unsaved edits, so switching tabs/pages or closing the
// browser can warn before throwing them away.
import { useEffect } from 'react'

const dirty = new Set()

export function hasUnsaved() {
  return dirty.size > 0
}

/** Ask before discarding edits. Returns true when it's fine to continue. */
export function confirmDiscard() {
  if (!hasUnsaved()) return true
  if (!window.confirm('You have unsaved changes. Leave without saving?')) return false
  dirty.clear()
  return true
}

export function useUnsaved(key, isDirty) {
  useEffect(() => {
    if (isDirty) dirty.add(key)
    else dirty.delete(key)
    return () => dirty.delete(key)
  }, [key, isDirty])
}

window.addEventListener('beforeunload', (e) => {
  if (hasUnsaved()) e.preventDefault()
})
