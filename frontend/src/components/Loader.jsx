import { useEffect, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import ParticleField from './ParticleField.jsx'
import { useSettings } from '../context/ContentContext.jsx'

// Amber-gold version of the logo, preloaded in index.html.
const LOGO = '/brand/logo-loader.webp'
const SHOW_FOR = 3.2 // seconds before the intro fades away
const EASE = [0.22, 1, 0.36, 1]

/** How far the plain-HTML splash (index.html) had faded in, so the intro can continue from there.
 *  Read while rendering, before App removes the splash. */
function splashOpacity() {
  const img = document.querySelector('#boot-splash img')
  return img ? Number(getComputedStyle(img).opacity) || 0 : 0
}

export default function Loader({ onDone }) {
  const [visible, setVisible] = useState(true)
  const [fromOpacity] = useState(splashOpacity)
  const reduceMotion = useReducedMotion()
  const { brand } = useSettings()

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false)
      setTimeout(onDone, 700)
    }, SHOW_FOR * 1000)
    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[200] bg-ink flex items-center justify-center overflow-hidden"
          exit={{ opacity: 0, transition: { duration: 0.7, ease: 'easeInOut' } }}
        >
          <ParticleField count={40} />

          {/* Warm glow behind the logo */}
          <motion.div
            aria-hidden
            className="absolute w-[40rem] h-[40rem] max-w-[140vw] max-h-[140vw] rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(212,150,30,0.20) 0%, rgba(212,150,30,0.06) 40%, transparent 68%)' }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={reduceMotion ? { opacity: 0.8, scale: 1 } : { opacity: [0, 1, 0.75], scale: 1 }}
            transition={{ duration: 2.4, ease: 'easeOut' }}
          />

          <motion.div
            className="relative"
            style={{ width: 'min(18rem, 64vw)' }}
            initial={{ opacity: fromOpacity, scale: fromOpacity || reduceMotion ? 1 : 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1, ease: EASE }}
          >
            <img src={LOGO} alt={brand.name} width="720" height="587" className="w-full h-auto select-none" draggable={false} />
            {/* The same logo, brightened and shown through a moving band: a light sweep across the gold */}
            {!reduceMotion && (
              <img
                src={LOGO}
                alt=""
                aria-hidden
                width="720"
                height="587"
                className="logo-shine absolute inset-0 w-full h-full select-none"
                draggable={false}
              />
            )}

            {/* Below the logo, positioned so the logo stays exactly where the HTML splash had it */}
            <div className="absolute left-1/2 top-full -translate-x-1/2 mt-8 flex flex-col items-center gap-5 w-[80vw] max-w-md">
              {brand.tagline && (
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.9, delay: 0.9, ease: EASE }}
                  className="font-script italic text-gold-light/90 text-lg sm:text-xl tracking-widest text-center"
                >
                  {brand.tagline}
                </motion.p>
              )}
              <div className="w-32 sm:w-40 h-px bg-gold/15 overflow-hidden" role="progressbar" aria-label="Loading">
                <motion.div
                  className="h-full bg-gold-gradient origin-left"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: SHOW_FOR, ease: 'easeInOut' }}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
