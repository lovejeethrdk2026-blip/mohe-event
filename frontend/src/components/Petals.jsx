import { useReducedMotion } from 'framer-motion'

const COLOURS = ['#E6C98A', '#F4ECDC', '#D9AE5F']

// Spread by fixed steps instead of at random, so every visit looks equally well balanced.
const PETALS = Array.from({ length: 16 }, (_, i) => ({
  '--left': `${(i * 37 + 4) % 100}%`,
  '--size': `${17 + ((i * 5) % 13)}px`,
  '--delay': `${((i * 7) % 16) * 0.4}s`,
  '--fall': `${7 + ((i * 3) % 5)}s`,
  '--drift': `${(i % 2 ? 1 : -1) * (40 + ((i * 13) % 60))}px`,
  '--colour': COLOURS[i % COLOURS.length],
}))

/** A shower of petals over the hero as the page opens. It falls twice, then stops. */
export default function Petals({ running }) {
  if (useReducedMotion()) return null
  return (
    <div aria-hidden className="petals absolute inset-0 pointer-events-none" data-running={running || undefined}>
      {PETALS.map((style, i) => (
        <span key={i} style={style}>
          <i />
        </span>
      ))}
    </div>
  )
}
