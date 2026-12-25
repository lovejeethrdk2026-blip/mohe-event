import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import SectionHeading from '../components/SectionHeading.jsx'
import ServiceIcon from '../components/ServiceIcon.jsx'
import { useSettings, useList } from '../context/ContentContext.jsx'

function ServiceCard({ service, index }) {
  const ref = useRef(null)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })

  const handleMove = (e) => {
    const rect = ref.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({ x: py * -10, y: px * 10 })
  }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: (index % 4) * 0.08 }}
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      style={{ transform: `perspective(800px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
      className="group relative border border-gold/20 bg-ink2 p-8 flex flex-col gap-5 transition-all duration-300 hover:border-gold/60 hover:shadow-gold"
      data-cursor-hover
    >
      <div className="absolute inset-0 bg-gold-gradient opacity-0 group-hover:opacity-[0.06] transition-opacity duration-500" />
      <div className="relative text-gold">
        <ServiceIcon name={service.icon} className="w-10 h-10" />
      </div>
      <h3 className="relative text-2xl font-medium text-ivory">{service.title}</h3>
      <p className="relative text-ivory/60 leading-relaxed text-sm">{service.description}</p>
      <div className="relative w-10 h-px bg-gold/50 group-hover:w-full transition-all duration-500" />
    </motion.div>
  )
}

export default function Services() {
  const { servicesSection } = useSettings()
  const services = useList('services')
  if (!services.length) return null
  return (
    <section id="services" className="relative bg-ink-gradient section-padding">
      <div className="max-w-7xl mx-auto">
        <SectionHeading {...servicesSection} />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service, i) => (
            <ServiceCard key={service.id} service={service} index={i} />
          ))}
        </div>
      </div>
    </section>
  )
}
