import Depth from '../components/Depth.jsx'
import Reveal from '../components/Reveal.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { useSettings, useList } from '../context/ContentContext.jsx'

export default function WhyChooseUs() {
  const { whyUsSection } = useSettings()
  const reasons = useList('whyUs')
  if (!reasons.length) return null
  return (
    <Depth tilt={30}>
      <section className="bg-bronze text-paper section-space selection:bg-paper selection:text-umber">
        <div className="page-width">
          <span aria-hidden className="monogram w-24 mx-auto mb-8" />
          {/* The section name is left out here: the monogram stands in for it. */}
          <SectionHeading title={whyUsSection.title} description={whyUsSection.description} align="center" />
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-14 gap-y-12 mt-16 text-center">
            {reasons.map((item, i) => (
              <Reveal as="li" key={item.id} className="flip-in" style={{ '--i': i % 3 }}>
                <div>
                  <h3 className="text-2xl mb-3">{item.title}</h3>
                  <p className="max-w-sm mx-auto">{item.description}</p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
    </Depth>
  )
}
