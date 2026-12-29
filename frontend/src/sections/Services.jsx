import SectionHeading from '../components/SectionHeading.jsx'
import ServiceIcon from '../components/ServiceIcon.jsx'
import Depth from '../components/Depth.jsx'
import Photo from '../components/Photo.jsx'
import Reveal from '../components/Reveal.jsx'
import { useSettings, useList, useGallery } from '../context/ContentContext.jsx'

export default function Services() {
  const { servicesSection } = useSettings()
  const services = useList('services')
  const { images } = useGallery()
  const photo = images[0]
  if (!services.length) return null

  return (
    <section id="services" className="bg-champagne section-space">
      <div className="page-width">
        <SectionHeading {...servicesSection} />
        <div className={`grid gap-10 lg:gap-14 mt-12 lg:mt-16 ${photo ? 'lg:grid-cols-[2fr_3fr]' : ''}`}>
          {photo && (
            <div>
              <div className="lg:sticky lg:top-24">
                <Depth>
                  <Photo
                    src={photo.src}
                    alt={photo.alt}
                    sizes="(min-width: 1024px) 38vw, 92vw"
                    className="w-full aspect-[4/3] lg:aspect-[3/4] lg:max-h-[calc(100svh-8rem)]"
                  />
                </Depth>
              </div>
            </div>
          )}
          <ul className="border-t border-gold/50">
            {services.map((service) => (
              <Reveal
                as="li"
                key={service.id}
                className="gold-rule draw-icon grid grid-cols-[2.5rem_1fr] md:grid-cols-[2.5rem_2fr_3fr] gap-x-5 gap-y-2 items-start py-7"
              >
                <ServiceIcon name={service.icon} className="w-9 h-9 text-bronze" />
                <h3 className="text-2xl leading-tight pt-0.5">{service.title}</h3>
                <p className="col-start-2 md:col-start-3">{service.description}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
