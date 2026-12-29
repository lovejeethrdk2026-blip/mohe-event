import { useRef } from 'react'
import { useInView } from 'framer-motion'

/**
 * Marks its element with data-shown the first time it is scrolled into view.
 * What moves, and how, is in index.css under "Reveals".
 */
export default function Reveal({ as: Tag = 'div', children, ...props }) {
  const ref = useRef(null)
  const shown = useInView(ref, { once: true, margin: '0px 0px -12% 0px' })
  return (
    <Tag ref={ref} data-shown={shown || undefined} {...props}>
      {children}
    </Tag>
  )
}

/**
 * Splits a heading so its words arrive one after another, inside a <Reveal>. They rise from behind
 * the line, or with `script` appear from left to right as if written. Line breaks are kept.
 */
export function Words({ children, script = false, start = 0 }) {
  let n = start
  return String(children ?? '')
    .split(/(\s+)/)
    .map((part, i) =>
      part.trim() ? (
        <span key={i} className={script ? 'word-written' : 'word-rise'} style={{ '--i': n++ }}>
          <span>{part}</span>
        </span>
      ) : (
        part
      ),
    )
}

/** How many words a text has, to start the next <Words> after it. */
export const wordCount = (text) => String(text ?? '').split(/\s+/).filter(Boolean).length
