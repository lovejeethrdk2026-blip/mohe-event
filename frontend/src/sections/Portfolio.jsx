import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { HiX, HiChevronLeft, HiChevronRight } from 'react-icons/hi'
import SectionHeading from '../components/SectionHeading.jsx'
import { useGallery, useSettings } from '../context/ContentContext.jsx'
import Depth from '../components/Depth.jsx'
import Tilt from '../components/Tilt.jsx'
import Photo from '../components/Photo.jsx'

// Photos shown before the visitor clicks "View More".
const INITIAL_COUNT = 10

export default function Portfolio() {
  const { images, status } = useGallery()
  // Photos that turn out not to load are taken out, so the rows close up around them.
  const [failed, setFailed] = useState([])
  const PORTFOLIO_IMAGES = images.filter((img) => !failed.includes(img.src))
  const { portfolioSection } = useSettings()
  const [activeIndex, setActiveIndex] = useState(null)
  const [expanded, setExpanded] = useState(false)
  const sectionRef = useRef(null)
  const reduceMotion = useReducedMotion()
  const visibleImages = expanded ? PORTFOLIO_IMAGES : PORTFOLIO_IMAGES.slice(0, INITIAL_COUNT)
  const active = activeIndex !== null ? PORTFOLIO_IMAGES[activeIndex] : null

  const toggleExpanded = () => {
    // Closing removes many rows above the button, so bring the visitor back to the gallery.
    if (expanded) sectionRef.current?.scrollIntoView()
    setExpanded(!expanded)
  }

  const isOpen = active !== null
  const count = PORTFOLIO_IMAGES.length
  const close = () => setActiveIndex(null)
  const step = (by) => setActiveIndex((i) => (i + by + count) % count)

  // Keyboard control and focus while a photo is open.
  const closeRef = useRef(null)
  useEffect(() => {
    if (!isOpen) return
    const opener = document.activeElement
    closeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveIndex(null)
      if (e.key === 'ArrowLeft') setActiveIndex((i) => (i - 1 + count) % count)
      if (e.key === 'ArrowRight') setActiveIndex((i) => (i + 1) % count)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      opener?.focus?.({ preventScroll: true })
    }
  }, [isOpen, count])

  return (
    <section ref={sectionRef} id="portfolio" className="page-width section-space">
      <SectionHeading {...portfolioSection} />

      {status !== 'loading' && count === 0 && <p className="mt-10 text-xl">New moments coming soon.</p>}

      {/* Rows that always fill the width, in the order set in the admin app. "Tall" photos get a narrower, upright frame. */}
      <div id="portfolio-grid" className="flex flex-wrap gap-3 sm:gap-4 mt-12 lg:mt-16">
        {visibleImages.map((img, i) => (
          <Depth
            key={img.id}
            className={`h-56 sm:h-80 lg:h-[24rem] hover:z-10 ${
              img.tall ? 'grow-[2] basis-32 sm:basis-52' : 'grow-[3] basis-44 sm:basis-[19rem]'
            }`}
          >
            <Tilt className="h-full">
              <button
                type="button"
                onClick={() => setActiveIndex(i)}
                aria-label={`Open photo: ${img.alt || i + 1}`}
                className="group block relative w-full h-full overflow-hidden bg-champagne"
              >
                <Photo
                  src={img.src}
                  alt={img.alt}
                  onError={() => setFailed((list) => [...list, img.src])}
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 60vw"
                  className="absolute inset-0 w-full h-full transition-transform duration-1000 ease-out group-hover:scale-[1.07]"
                />
              </button>
            </Tilt>
          </Depth>
        ))}
      </div>

      {count > INITIAL_COUNT && (
        <div className="mt-12 flex justify-center">
          <button type="button" onClick={toggleExpanded} aria-expanded={expanded} aria-controls="portfolio-grid" className="btn">
            {expanded ? 'View less' : 'View more'}
          </button>
        </div>
      )}

      <AnimatePresence>
        {active && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Photo viewer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={close}
            className="fixed inset-0 z-[150] bg-paper flex flex-col items-center justify-center gap-4 p-5 sm:p-8"
          >
            <motion.img
              key={active.src}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.92, rotateY: 18, transformPerspective: 1200 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              src={active.src}
              alt={active.alt}
              onClick={(e) => e.stopPropagation()}
              className="min-h-0 max-w-full object-contain"
            />
            <div onClick={(e) => e.stopPropagation()} className="shrink-0 w-full max-w-3xl flex items-center justify-between gap-4">
              <div className="flex text-2xl">
                <button type="button" onClick={() => step(-1)} className="grid place-items-center w-11 h-11 hover:text-bronze" aria-label="Previous photo">
                  <HiChevronLeft />
                </button>
                <button type="button" onClick={() => step(1)} className="grid place-items-center w-11 h-11 hover:text-bronze" aria-label="Next photo">
                  <HiChevronRight />
                </button>
              </div>
              <p className="text-center">{active.alt}</p>
              <button ref={closeRef} type="button" onClick={close} className="grid place-items-center w-11 h-11 text-2xl hover:text-bronze" aria-label="Close">
                <HiX />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
