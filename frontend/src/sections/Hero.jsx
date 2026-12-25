import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import ParticleField from '../components/ParticleField.jsx'
import MagneticButton from '../components/MagneticButton.jsx'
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

export default function Hero() {
  const ref = useRef(null)
  const heroImage = useSiteImage('hero')
  const { hero } = useSettings()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '40%'])
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.15])

  return (
    <section id="home" ref={ref} className="relative h-screen w-full overflow-hidden bg-ink">
      <motion.div style={{ y, scale }} className="absolute inset-0">
        {heroImage.src && (
          <img
            // sizes and srcSet before src (see Portfolio.jsx)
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
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/55 to-ink" />
        <div className="absolute inset-0 bg-ink/30" />
      </motion.div>

      <ParticleField count={70} />

      <motion.div
        style={{ opacity }}
        className="relative z-10 h-full flex flex-col items-center justify-center text-center px-6"
      >
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="font-sans text-xs sm:text-sm uppercase tracking-[0.4em] text-gold mb-6"
        >
          {hero.eyebrow}
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-medium text-ivory leading-[1.05] max-w-5xl"
        >
          {hero.title}
          {hero.highlight && (
            <>
              {' '}
              <span className="text-shimmer italic">{hero.highlight}</span>
            </>
          )}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.9 }}
          className="font-script italic text-xl sm:text-2xl text-ivory/80 mt-6 max-w-xl"
        >
          {hero.subtitle}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 1.2 }}
          className="flex flex-col sm:flex-row items-center gap-5 mt-12"
        >
          <MagneticButton href="#contact" variant="filled">{hero.primaryButton}</MagneticButton>
          <MagneticButton href="#portfolio" variant="outline">{hero.secondaryButton}</MagneticButton>
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8, duration: 1 }}
        className="absolute bottom-8 inset-x-0 flex justify-center z-10"
      >
        <div className="flex flex-col items-center gap-2 text-ivory/60 text-xs uppercase tracking-[0.3em]">
          <span>Scroll</span>
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
            className="w-px h-8 bg-gold/70"
          />
        </div>
      </motion.div>
    </section>
  )
}
