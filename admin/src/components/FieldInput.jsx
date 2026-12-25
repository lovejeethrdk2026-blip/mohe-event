// One form control, chosen from a backend schema field definition.
import { HiStar } from 'react-icons/hi'
import { Field, inputClass } from './ui.jsx'

const INPUT_TYPES = { email: 'email', tel: 'tel', url: 'url', number: 'number' }

/** Value as the form keeps it (always a string, so inputs stay controlled). */
export const toFormValue = (value) => (value === undefined || value === null ? '' : String(value))

/** Pull the map address out of pasted <iframe> code, for the live preview. */
export function mapSrc(value) {
  const text = String(value || '').trim()
  const m = text.match(/\ssrc\s*=\s*["']([^"']+)["']/i)
  const src = (m ? m[1] : text).replace(/&amp;/g, '&')
  try {
    const u = new URL(src)
    return u.protocol === 'https:' && /(^|\.)google\.[a-z.]{2,6}$/i.test(u.hostname) && u.pathname.startsWith('/maps')
      ? u.toString()
      : ''
  } catch {
    return ''
  }
}

export default function FieldInput({ id, field, value, onChange }) {
  const common = {
    id,
    value,
    onChange: (e) => onChange(e.target.value),
    placeholder: field.placeholder,
    required: field.required,
    className: inputClass,
  }
  const over = field.max && value.length > field.max * 0.85
  const counter =
    field.max && (field.type === 'textarea' || field.type === 'text') ? (
      <span className={`text-[11px] ${value.length > field.max ? 'text-red-300' : 'text-ivory/35'}`}>
        {value.length}/{field.max}
      </span>
    ) : null

  let control
  switch (field.type) {
    case 'textarea':
      control = <textarea {...common} rows={field.rows || 3} maxLength={field.max} className={`${inputClass} resize-y leading-relaxed`} />
      break
    case 'select':
      control = (
        <select {...common} className={`${inputClass} pr-8`}>
          {field.options.map((o) => (
            <option key={o.value} value={o.value} className="bg-ink">
              {o.label}
            </option>
          ))}
        </select>
      )
      break
    case 'rating':
      control = (
        <div className="flex gap-1" role="radiogroup" aria-labelledby={`${id}-label`}>
          {Array.from({ length: field.max - field.min + 1 }, (_, i) => field.min + i).map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={String(n) === value}
              aria-label={`${n} star${n === 1 ? '' : 's'}`}
              onClick={() => onChange(String(n))}
              className={`text-2xl transition-colors gold-ring ${Number(value) >= n ? 'text-gold' : 'text-ivory/20 hover:text-gold/60'}`}
            >
              <HiStar />
            </button>
          ))}
        </div>
      )
      break
    case 'mapEmbed': {
      const src = mapSrc(value)
      control = (
        <div className="flex flex-col gap-3">
          <textarea {...common} rows={2} placeholder='<iframe src="https://www.google.com/maps/embed?..."></iframe>' className={`${inputClass} font-mono text-xs`} />
          {src ? (
            <iframe
              src={src}
              title="Map preview"
              className="w-full h-48 border border-gold/20"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : value.trim() ? (
            <p className="text-xs text-red-300">This doesn&rsquo;t look like a Google Maps embed link yet.</p>
          ) : null}
        </div>
      )
      break
    }
    default:
      control = (
        <input
          {...common}
          type={INPUT_TYPES[field.type] || 'text'}
          inputMode={field.type === 'tel' ? 'tel' : field.type === 'url' ? 'url' : undefined}
          min={field.type === 'number' ? field.min : undefined}
          max={field.type === 'number' ? field.max : undefined}
          step={field.type === 'number' ? 1 : undefined}
          maxLength={field.type === 'text' ? field.max : undefined}
        />
      )
  }

  return (
    <Field
      label={
        <span id={`${id}-label`} className="flex items-center justify-between gap-3">
          <span>
            {field.label}
            {field.required && <span className="text-gold"> *</span>}
          </span>
          {over && counter}
        </span>
      }
      htmlFor={field.type === 'rating' ? undefined : id}
      hint={field.help}
    >
      {control}
    </Field>
  )
}
