import { useCountUp } from '../hooks/useCountUp.js'
import Depth from '../components/Depth.jsx'
import Photo from '../components/Photo.jsx'
import Reveal, { Words, wordCount } from '../components/Reveal.jsx'
import { useSiteImage, useSettings, useList, useGallery } from '../context/ContentContext.jsx'

function Stat({ value, suffix, label }) {
  const { ref, value: count } = useCountUp(value)
  return (
    <div ref={ref} className="flex flex-col-reverse">
      <dt>{label}</dt>
      <dd className="font-display text-4xl sm:text-5xl text-bronze">
        {count}{suffix}
      </dd>
    </div>
  )
}

export default function About() {
  const aboutImage = useSiteImage('about')
  const { about } = useSettings()
  const stats = useList('stats')
  const { images } = useGallery()
  const second = images[1]

  return (
    <section id="about" className="page-width pb-[clamp(4.5rem,9vw,8.5rem)]">
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-14">
        <Depth className="aspect-[4/5] lg:aspect-auto lg:min-h-[46rem]">
          <div className="absolute inset-0 bg-champagne">
            {aboutImage.src && (
              <Photo src={aboutImage.src} alt={aboutImage.alt} sizes="(min-width: 1024px) 48vw, 92vw" className="w-full h-full" />
            )}
          </div>
        </Depth>

        <div className="flex flex-col gap-7 lg:py-4">
          {about.eyebrow && <p className="caps text-bronze">{about.eyebrow}</p>}
          <Reveal as="h2" className="heading words whitespace-pre-line">
            <Words>{about.title}</Words>
            {about.highlight && (
              <>
                {' '}
                <span className="font-script text-[1.3em] leading-none text-bronze">
                  <Words script start={wordCount(about.title)}>{about.highlight}</Words>
                </span>
              </>
            )}
          </Reveal>
          {second && (
            <Depth className="w-full lg:w-2/3">
              <Photo src={second.src} alt={second.alt} sizes="(min-width: 1024px) 32vw, 92vw" className="w-full aspect-[5/3]" />
            </Depth>
          )}
          {about.quote && <p className="font-display text-2xl leading-snug max-w-xl">{about.quote}</p>}
          {about.body && <p className="max-w-xl whitespace-pre-line">{about.body}</p>}
          <a href="#services" className="text-link self-start">See our services</a>
        </div>
      </div>

      {stats.length > 0 && (
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-8 mt-14 lg:mt-20 pt-10 border-t border-gold/50">
          {stats.map((stat) => (
            <Stat key={stat.id} value={stat.value} suffix={stat.suffix} label={stat.label} />
          ))}
        </dl>
      )}
    </section>
  )
}
