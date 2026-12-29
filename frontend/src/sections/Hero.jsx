import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import Petals from '../components/Petals.jsx'
import Reveal, { Words, wordCount } from '../components/Reveal.jsx'
import { useSiteImage, useSettings } from '../context/ContentContext.jsx'
import { photoSrcSet } from '../lib/api.js'

/**
 * Background video over the hero photo. It stays invisible until it really plays, so the photo
 * shows while it loads, when it can't play, and for visitors who asked for less motion or less data.
 */
function HeroVideo({ src }) {
  const ref = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [allowed] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData,
  )

  useEffect(() => {
    const video = ref.current
    if (!video) return
    // Browsers only start a video on their own when it is muted. React sets "muted" too late for some.
    video.muted = true
    video.defaultMuted = true
    // Play only while the hero is on screen.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {}) // refused: the photo stays
      else video.pause()
    })
    observer.observe(video)
    return () => observer.disconnect()
  }, [src, allowed])

  if (!allowed) return null
  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      aria-hidden
      tabIndex={-1}
      onPlaying={() => setPlaying(true)}
      onError={() => setPlaying(false)}
      className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-1000 ${
        playing ? 'opacity-100' : 'opacity-0'
      }`}
    />
  )
}

const SPRING = { stiffness: 60, damping: 18 }

export default function Hero({ opened, onReady }) {
  const frameRef = useRef(null)
  const reduceMotion = useReducedMotion()

  // Two layers at different depths: the photo far away, the seal close by. They move by
  // different amounts with the mouse and while scrolling. Mouse position runs from -1 to 1.
  const mouseX = useSpring(useMotionValue(0), SPRING)
  const mouseY = useSpring(useMotionValue(0), SPRING)
  const { scrollYProgress } = useScroll({ target: frameRef, offset: ['start start', 'end start'] })
  const photoX = useTransform(mouseX, (v) => v * -14)
  const photoY = useTransform([mouseY, scrollYProgress], ([m, s]) => m * -10 + s * 140)
  const sealX = useTransform(mouseX, (v) => v * 12)
  const sealY = useTransform([mouseY, scrollYProgress], ([m, s]) => m * 8 - s * 60)
  const sealRotateY = useTransform(mouseX, (v) => v * 14)
  const sealRotateX = useTransform(mouseY, (v) => v * -14)

  const onPointerMove = (e) => {
    if (reduceMotion || e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    mouseX.set(((e.clientX - box.left) / box.width - 0.5) * 2)
    mouseY.set(((e.clientY - box.top) / box.height - 0.5) * 2)
  }
  const onPointerLeave = () => {
    mouseX.set(0)
    mouseY.set(0)
  }

  const heroImage = useSiteImage('hero')
  const { hero, brand } = useSettings()

  return (
    <section id="home" className="pt-20">
      <div
        ref={frameRef}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        className="relative h-[calc(100svh-5rem)] min-h-[26rem] overflow-hidden bg-champagne"
      >
        <div className="hero-settle absolute inset-0" style={{ animationPlayState: opened ? 'running' : 'paused' }}>
          {/* A little larger than the frame, so its edges never show while it moves */}
          <motion.div className="absolute -inset-5" style={reduceMotion ? undefined : { x: photoX, y: photoY }}>
            {heroImage.src && (
              <img
                // sizes and srcSet before src (see Photo.jsx)
                onLoad={onReady}
                onError={onReady}
                fetchpriority="high"
                decoding="async"
                sizes="100vw"
                srcSet={photoSrcSet(heroImage.src, [960, 1280, 1600, 2000])}
                src={heroImage.src}
                alt={heroImage.alt}
                className="w-full h-full object-cover"
              />
            )}
            {heroImage.video && <HeroVideo key={heroImage.video} src={heroImage.video} />}
          </motion.div>
        </div>
        {/* Keeps the seal readable on any photo, without darkening the rest of it */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-umber/80 to-transparent" />
        <Petals running={opened} />

        <a href="#welcome" className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center text-center text-paper">
          <motion.span
            aria-hidden
            style={reduceMotion ? undefined : { x: sealX, y: sealY, rotateX: sealRotateX, rotateY: sealRotateY, transformPerspective: 500 }}
            className="grid place-items-center w-28 h-28 rounded-full border border-paper/80 outline outline-1 outline-offset-4 outline-paper/40"
          >
            <span className="monogram w-16" />
          </motion.span>
          {brand.tagline && <span className="font-script text-4xl sm:text-5xl mt-6 whitespace-nowrap">{brand.tagline}</span>}
          <span className="caps mt-2 py-2">Scroll to explore</span>
        </a>
      </div>

      <div id="welcome" className="page-width section-space flex flex-col items-center text-center">
        {hero.eyebrow && <p className="caps text-bronze mb-6">{hero.eyebrow}</p>}
        <Reveal as="h1" className="words text-[clamp(2.5rem,6vw,5.25rem)] leading-[1.05] max-w-5xl">
          <Words>{hero.title}</Words>
          {hero.highlight && (
            <>
              {' '}
              <span className="block font-script text-[1.35em] leading-[1.05] text-bronze">
                <Words script start={wordCount(hero.title)}>{hero.highlight}</Words>
              </span>
            </>
          )}
        </Reveal>
        {hero.subtitle && <p className="text-xl mt-6">{hero.subtitle}</p>}
        <div className="flex flex-col sm:flex-row items-center gap-x-10 gap-y-4 mt-10">
          {hero.primaryButton && <a href="#contact" className="btn">{hero.primaryButton}</a>}
          {hero.secondaryButton && <a href="#portfolio" className="text-link">{hero.secondaryButton}</a>}
        </div>
      </div>
    </section>
  )
}
