import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import { HiStar } from 'react-icons/hi'
import SectionHeading from '../components/SectionHeading.jsx'
import { useSiteImage, useSettings, useList } from '../context/ContentContext.jsx'
import { photoAtWidth } from '../lib/api.js'

export default function Testimonials() {
  const [index, setIndex] = useState(0)
  const background = useSiteImage('testimonials')
  // The faint background photo is only downloaded when the section is coming into view.
  const sectionRef = useRef(null)
  const nearView = useInView(sectionRef, { once: true, margin: '600px 0px' })
  const backgroundSrc = nearView ? photoAtWidth(background.src, 1200) : ''
  const { testimonialsSection } = useSettings()
  const testimonials = useList('testimonials')
  const count = testimonials.length

  useEffect(() => {
    if (count < 2) return
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 5000)
    return () => clearInterval(id)
  }, [count])

  if (!count) return null
  const active = index % count
  const current = testimonials[active]

  return (
    <section id="testimonials" ref={sectionRef} className="relative bg-ink2 section-padding overflow-hidden">
      <div
        className="absolute inset-0 opacity-15"
        style={{
          backgroundImage: backgroundSrc ? `url("${backgroundSrc.replace(/"/g, '%22')}")` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div className="absolute inset-0 bg-ink/85" />

      <div className="relative max-w-3xl mx-auto">
        <SectionHeading {...testimonialsSection} />

        <div className="relative h-[280px] sm:h-[260px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6 }}
              className="glass p-10 sm:p-12 flex flex-col items-center text-center gap-5 absolute inset-0"
            >
              <div className="flex gap-1 text-gold">
                {Array.from({ length: current.rating }).map((_, i) => (
                  <HiStar key={i} />
                ))}
              </div>
              <p className="font-script italic text-xl sm:text-2xl text-ivory/85 leading-relaxed">
                &ldquo;{current.quote}&rdquo;
              </p>
              <div className="mt-2">
                <p className="text-ivory font-medium">{current.name}</p>
                <p className="text-gold text-xs uppercase tracking-[0.2em] mt-1">{current.event}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex justify-center gap-3 mt-8">
          {testimonials.map((t, i) => (
            <button
              key={t.id}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === active ? 'w-8 bg-gold' : 'w-3 bg-gold/30'
              }`}
              aria-label={`Go to testimonial ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
