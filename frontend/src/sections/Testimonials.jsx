import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import { HiStar } from 'react-icons/hi'
import Depth from '../components/Depth.jsx'
import { useSiteImage, useSettings, useList } from '../context/ContentContext.jsx'
import { photoAtWidth } from '../lib/api.js'

export default function Testimonials() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduceMotion = useReducedMotion()
  const background = useSiteImage('testimonials')
  // The background photo is only downloaded when the section is coming into view.
  const sectionRef = useRef(null)
  const nearView = useInView(sectionRef, { once: true, margin: '600px 0px' })
  const backgroundSrc = nearView ? photoAtWidth(background.src, 1600) : ''
  const { testimonialsSection } = useSettings()
  const testimonials = useList('testimonials')
  const count = testimonials.length

  useEffect(() => {
    if (count < 2 || paused || reduceMotion) return
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 7000)
    return () => clearInterval(id)
  }, [count, paused, reduceMotion, index])

  if (!count) return null
  const active = index % count

  return (
    <section
      id="testimonials"
      ref={sectionRef}
      className="bg-champagne bg-cover bg-center px-5 sm:px-8 py-16 sm:py-28"
      style={{ backgroundImage: backgroundSrc ? `url("${backgroundSrc.replace(/"/g, '%22')}")` : undefined }}
    >
      <Depth className="mx-auto max-w-5xl">
        <div
          className="bg-paper px-6 sm:px-16 py-14 sm:py-20 flex flex-col items-center text-center"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <span aria-hidden className="monogram w-24 text-gold" />
          <h2 className="caps mt-5 text-bronze">{testimonialsSection.title}</h2>
          {testimonialsSection.description && <p className="mt-3">{testimonialsSection.description}</p>}

          {/* All quotes share one grid cell, so the panel is as tall as the longest and never jumps.
              The old quote fades out completely before the new one turns in. */}
          <div className="grid mt-10 w-full">
            {testimonials.map((t, i) => (
              <figure
                key={t.id}
                aria-hidden={i !== active}
                className={`[grid-area:1/1] self-center flex flex-col items-center transition ${
                  i === active
                    ? 'opacity-100 duration-700 delay-300 motion-reduce:delay-0 ease-out [transform:perspective(1000px)]'
                    : 'opacity-0 duration-300 ease-in pointer-events-none [transform:perspective(1000px)_rotateY(70deg)]'
                }`}
              >
                <blockquote className="font-display text-[clamp(1.5rem,3.2vw,2.5rem)] leading-[1.25] max-w-3xl text-balance">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-7">
                  <span role="img" aria-label={`${t.rating} out of 5 stars`} className="flex justify-center gap-1 text-gold mb-3">
                    {Array.from({ length: t.rating }).map((_, n) => (
                      <HiStar key={n} aria-hidden />
                    ))}
                  </span>
                  <span className="block font-script text-3xl">{t.name}</span>
                  <span className="block mt-1">{t.event}</span>
                </figcaption>
              </figure>
            ))}
          </div>

          {count > 1 && (
            <div className="flex justify-center mt-8">
              {testimonials.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  className="group grid place-items-center w-11 h-11"
                  aria-label={`Show review from ${t.name}`}
                  aria-current={i === active}
                >
                  <span className={`w-2.5 h-2.5 rounded-full border border-bronze transition-colors duration-200 ${i === active ? 'bg-bronze' : 'group-hover:bg-gold/40'}`} />
                </button>
              ))}
            </div>
          )}
        </div>
      </Depth>
    </section>
  )
}
