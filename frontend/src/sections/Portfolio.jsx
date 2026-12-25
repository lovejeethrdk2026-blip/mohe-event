import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { HiX, HiChevronLeft, HiChevronRight } from 'react-icons/hi'
import SectionHeading from '../components/SectionHeading.jsx'
import { useGallery, useSettings } from '../context/ContentContext.jsx'
import { photoSrcSet } from '../lib/api.js'

// Photos shown before the visitor clicks "View More".
const INITIAL_COUNT = 10

export default function Portfolio() {
  const { images: PORTFOLIO_IMAGES, status } = useGallery()
  const { portfolioSection } = useSettings()
  const [activeIndex, setActiveIndex] = useState(null)
  const [expanded, setExpanded] = useState(false)
  const sectionRef = useRef(null)
  const visibleImages = expanded ? PORTFOLIO_IMAGES : PORTFOLIO_IMAGES.slice(0, INITIAL_COUNT)
  const active = activeIndex !== null ? PORTFOLIO_IMAGES[activeIndex] : null

  const toggleExpanded = () => {
    // Closing removes many rows above the button, so bring the visitor back to the gallery.
    if (expanded) sectionRef.current?.scrollIntoView()
    setExpanded(!expanded)
  }

  const close = () => setActiveIndex(null)
  const prev = (e) => {
    e.stopPropagation()
    setActiveIndex((i) => (i - 1 + PORTFOLIO_IMAGES.length) % PORTFOLIO_IMAGES.length)
  }
  const next = (e) => {
    e.stopPropagation()
    setActiveIndex((i) => (i + 1) % PORTFOLIO_IMAGES.length)
  }

  return (
    <section ref={sectionRef} id="portfolio" className="relative bg-ink section-padding">
      <div className="max-w-7xl mx-auto">
        <SectionHeading {...portfolioSection} />

        {status !== 'loading' && PORTFOLIO_IMAGES.length === 0 && (
          <p className="text-center font-script italic text-xl text-ivory/50">New moments coming soon.</p>
        )}
        <div id="portfolio-grid" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 grid-flow-dense">
          {visibleImages.map((img, i) => (
            <motion.button
              key={img.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: (i % 4) * 0.07 }}
              onClick={() => setActiveIndex(i)}
              className={`group relative overflow-hidden border border-gold/15 hover:border-gold/60 transition-colors duration-300 ${
                img.tall ? 'row-span-2 aspect-[3/5]' : 'aspect-[4/5]'
              }`}
              data-cursor-hover
            >
              {/* loading, sizes and srcSet before src: React sets them in this order, and the
                  browser starts downloading as soon as src is set. */}
              <img
                loading="lazy"
                decoding="async"
                sizes="(min-width: 1024px) 23vw, (min-width: 640px) 31vw, 48vw"
                srcSet={photoSrcSet(img.src, [480, 800, 1200])}
                src={img.src}
                alt={img.alt}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-ink/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                <span className="text-gold text-xs uppercase tracking-[0.25em] border border-gold px-4 py-2">
                  View
                </span>
              </div>
              <div className="absolute inset-0 border-2 border-gold opacity-0 group-hover:opacity-100 scale-95 group-hover:scale-100 transition-all duration-500" />
            </motion.button>
          ))}
        </div>

        {PORTFOLIO_IMAGES.length > INITIAL_COUNT && (
          <div className="mt-12 flex justify-center">
            <button
              type="button"
              onClick={toggleExpanded}
              aria-expanded={expanded}
              aria-controls="portfolio-grid"
              className="gold-ring border border-gold text-gold px-8 py-3 text-xs uppercase tracking-[0.2em] hover:bg-gold hover:text-ink transition-all duration-300"
              data-cursor-hover
            >
              {expanded ? 'View Less' : 'View More'}
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            className="fixed inset-0 z-[150] bg-ink/95 backdrop-blur-md flex items-center justify-center px-6"
          >
            <button onClick={close} className="absolute top-6 right-6 text-ivory text-3xl hover:text-gold" aria-label="Close">
              <HiX />
            </button>
            <button onClick={prev} className="absolute left-4 sm:left-10 text-ivory text-3xl hover:text-gold" aria-label="Previous">
              <HiChevronLeft />
            </button>
            <button onClick={next} className="absolute right-4 sm:right-10 text-ivory text-3xl hover:text-gold" aria-label="Next">
              <HiChevronRight />
            </button>
            <motion.img
              key={activeIndex}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              src={active.src}
              alt={active.alt}
              className="max-h-[80vh] max-w-full object-contain border border-gold/30"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
