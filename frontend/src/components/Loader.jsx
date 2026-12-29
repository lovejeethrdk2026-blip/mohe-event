import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSettings } from '../context/ContentContext.jsx'

const SHOW_FOR = 1.6 // seconds before the intro fades away
const FADE = 0.6

/** Continues from the plain-HTML splash in index.html: same logo, same place, then the tagline. */
export default function Loader({ onDone }) {
  const [visible, setVisible] = useState(true)
  const { brand } = useSettings()

  useEffect(() => {
    const hide = setTimeout(() => setVisible(false), SHOW_FOR * 1000)
    const done = setTimeout(onDone, (SHOW_FOR + FADE) * 1000)
    return () => {
      clearTimeout(hide)
      clearTimeout(done)
    }
  }, [onDone])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[200] bg-paper flex items-center justify-center"
          exit={{ opacity: 0, transition: { duration: FADE, ease: 'easeInOut' } }}
        >
          <div className="relative" style={{ width: 'min(18rem, 64vw)' }}>
            <img src="/brand/logo-loader.webp" alt={brand.name} width="720" height="587" className="w-full h-auto" />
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
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
