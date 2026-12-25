import { motion } from 'framer-motion'
import SectionHeading from '../components/SectionHeading.jsx'
import { useSettings, useList } from '../context/ContentContext.jsx'

export default function Process() {
  const { processSection } = useSettings()
  const steps = useList('process')
  if (!steps.length) return null
  return (
    <section id="process" className="relative bg-ink section-padding">
      <div className="max-w-4xl mx-auto">
        <SectionHeading {...processSection} />

        <div className="relative pl-10 sm:pl-16">
          <div className="absolute left-[7px] sm:left-[15px] top-2 bottom-2 w-px bg-gold/25" />

          {steps.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              className="relative pb-14 last:pb-0"
            >
              <span className="absolute -left-10 sm:-left-16 top-0 w-4 h-4 rounded-full bg-ink border-2 border-gold shadow-gold-sm" />
              <span className="font-script italic text-gold text-sm tracking-widest">
                Step {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="text-2xl sm:text-3xl font-medium text-ivory mt-1 mb-2">{item.title}</h3>
              <p className="text-ivory/60 leading-relaxed max-w-xl">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
