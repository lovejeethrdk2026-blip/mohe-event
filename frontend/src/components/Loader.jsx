import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useSettings } from '../context/ContentContext.jsx'

const MIN_HOLD = 1300 // ms the closed card is shown at least
const MAX_HOLD = 3500 // ms after which it opens even if the hero photo is still loading
const OPEN_FOR = 1.5 // seconds the two halves take to swing open

/** How far the plain-HTML splash (index.html) had faded in, so the logo continues from there without a jump.
 *  Read while rendering, before App removes the splash. */
function splashOpacity() {
  const img = document.querySelector('#boot-splash img')
  return img ? Number(getComputedStyle(img).opacity) || 0 : 0
}

/** The whole card front. Each half shows its own side of it, so logo and tagline part down the middle. */
function CardFront({ brand, fromOpacity }) {
  return (
    <div className="absolute inset-y-0 w-screen flex items-center justify-center">
      <motion.div
        className="relative"
        style={{ width: 'min(18rem, 64vw)' }}
        initial={{ opacity: fromOpacity }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        <img src="/brand/logo-loader.webp" alt="" width="720" height="587" className="w-full h-auto" />
        {brand.tagline && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="absolute left-1/2 top-full -translate-x-1/2 mt-6 whitespace-nowrap font-script text-3xl text-bronze"
          >
            {brand.tagline}
          </motion.p>
        )}
      </motion.div>
    </div>
  )
}

/** The gold edge where the halves meet, and the shade that falls on a half as it turns away. */
function Fold({ open, edge }) {
  return (
    <motion.div
      aria-hidden
      className="absolute inset-0 bg-umber/40"
      initial={false}
      animate={{ opacity: open ? 1 : 0 }}
      transition={{ duration: OPEN_FOR * 0.7, ease: 'easeIn' }}
    >
      <div className={`absolute inset-y-0 w-0.5 bg-gold ${edge}`} />
    </motion.div>
  )
}

/**
 * The intro: a gate-fold invitation card whose two halves swing open like doors.
 * `ready` says the hero photo behind it has loaded, so the card never opens onto an empty page.
 */
export default function Loader({ ready, onOpen, onDone }) {
  const { brand } = useSettings()
  const reduceMotion = useReducedMotion()
  const [fromOpacity] = useState(splashOpacity)
  const [held, setHeld] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const open = (held && ready) || timedOut

  useEffect(() => {
    const min = setTimeout(() => setHeld(true), MIN_HOLD)
    const max = setTimeout(() => setTimedOut(true), MAX_HOLD)
    return () => {
      clearTimeout(min)
      clearTimeout(max)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    onOpen()
    const done = setTimeout(onDone, OPEN_FOR * 1000)
    return () => clearTimeout(done)
  }, [open, onOpen, onDone])

  const half = (side) => ({
    initial: false,
    animate: reduceMotion ? { opacity: open ? 0 : 1 } : { rotateY: open ? (side === 'left' ? 95 : -95) : 0 },
    transition: { duration: reduceMotion ? 0.3 : OPEN_FOR, ease: [0.65, 0, 0.2, 1] },
    style: { transformOrigin: side === 'left' ? '0% 50%' : '100% 50%', backfaceVisibility: 'hidden' },
  })

  return (
    <div
      role="status"
      aria-label={`Loading ${brand.name}`}
      className={`fixed inset-0 z-[200] overflow-hidden [perspective:1400px] ${open ? 'pointer-events-none' : ''}`}
    >
      <motion.div {...half('left')} className="absolute inset-y-0 left-0 w-1/2 overflow-hidden bg-paper">
        <div className="absolute inset-y-0 left-0">
          <CardFront brand={brand} fromOpacity={fromOpacity} />
        </div>
        <Fold open={open} edge="right-0" />
      </motion.div>
      <motion.div {...half('right')} className="absolute inset-y-0 right-0 w-1/2 overflow-hidden bg-paper">
        <div className="absolute inset-y-0 -left-[50vw]">
          <CardFront brand={brand} fromOpacity={fromOpacity} />
        </div>
        <Fold open={open} edge="left-0" />
      </motion.div>
    </div>
  )
}
