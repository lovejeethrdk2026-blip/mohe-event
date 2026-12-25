import { motion } from 'framer-motion'
import SectionHeading from '../components/SectionHeading.jsx'
import { useSettings, useList } from '../context/ContentContext.jsx'

export default function WhyChooseUs() {
  const { whyUsSection } = useSettings()
  const reasons = useList('whyUs')
  if (!reasons.length) return null
  return (
    <section className="relative bg-ink2 section-padding">
      <div className="max-w-7xl mx-auto">
        <SectionHeading {...whyUsSection} />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-gold/15">
          {reasons.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: (i % 3) * 0.1 }}
              className="bg-ink p-8 flex flex-col gap-3 hover:bg-ink2 transition-colors duration-300"
            >
              <span className="font-script italic text-3xl text-gold">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="text-xl font-medium text-ivory">{item.title}</h3>
              <p className="text-ivory/60 text-sm leading-relaxed">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
