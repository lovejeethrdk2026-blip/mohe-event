import { motion } from 'framer-motion'
import { useCountUp } from '../hooks/useCountUp.js'
import { useSiteImage, useSettings, useList } from '../context/ContentContext.jsx'
import { photoSrcSet } from '../lib/api.js'

function Stat({ value, suffix, label }) {
  const { ref, value: count } = useCountUp(value)
  return (
    <div ref={ref} className="flex flex-col gap-1">
      <span className="text-3xl sm:text-4xl font-display text-gold">
        {count}{suffix}
      </span>
      <span className="text-xs uppercase tracking-[0.2em] text-ivory/60">{label}</span>
    </div>
  )
}

export default function About() {
  const aboutImage = useSiteImage('about')
  const { about } = useSettings()
  const stats = useList('stats')
  return (
    <section id="about" className="relative bg-ink section-padding overflow-hidden">
      <div className="grid lg:grid-cols-2 gap-16 items-center max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <div className="relative aspect-[4/5] overflow-hidden border border-gold/30">
            {aboutImage.src && (
              <img
                // sizes and srcSet before src (see Portfolio.jsx)
                loading="lazy"
                decoding="async"
                sizes="(min-width: 1024px) 40vw, 90vw"
                srcSet={photoSrcSet(aboutImage.src, [480, 800, 1200])}
                src={aboutImage.src}
                alt={aboutImage.alt}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent" />
          </div>
          <div className="absolute -bottom-8 -right-8 hidden sm:block w-40 h-52 border border-gold/40 -z-10" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-6"
        >
          {about.eyebrow && <span className="text-xs uppercase tracking-[0.3em] text-gold">{about.eyebrow}</span>}
          <h2 className="text-4xl sm:text-5xl font-medium text-ivory leading-tight whitespace-pre-line">
            {about.title}
            {about.highlight && (
              <>
                {' '}
                <span className="italic text-gold">{about.highlight}</span>
              </>
            )}
          </h2>
          <div className="w-16 h-px bg-gold" />
          {about.quote && (
            <p className="font-script italic text-lg sm:text-xl text-ivory/75">&ldquo;{about.quote}&rdquo;</p>
          )}
          {about.body && <p className="text-ivory/65 leading-relaxed whitespace-pre-line">{about.body}</p>}

          {stats.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mt-6">
              {stats.map((stat) => (
                <Stat key={stat.id} value={stat.value} suffix={stat.suffix} label={stat.label} />
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </section>
  )
}
