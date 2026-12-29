import { useState } from 'react'
import { motion } from 'framer-motion'
import { HiMinus, HiPlus } from 'react-icons/hi'
import Reveal from '../components/Reveal.jsx'
import SectionHeading from '../components/SectionHeading.jsx'
import { useSettings, useList } from '../context/ContentContext.jsx'

function Step({ item, number, open, onToggle }) {
  const id = `step-${number}`
  return (
    <Reveal as="li" className="gold-rule">
      <h3>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={id}
          className="w-full flex items-baseline gap-5 py-6 text-left text-2xl sm:text-4xl transition-colors duration-200 hover:text-bronze"
        >
          <span className="text-bronze tabular-nums">{String(number).padStart(2, '0')}.</span>
          <span className="grow">{item.title}</span>
          <span aria-hidden className="self-center text-lg text-bronze">{open ? <HiMinus /> : <HiPlus />}</span>
        </button>
      </h3>
      <motion.div
        id={id}
        initial={false}
        animate={open ? { height: 'auto', opacity: 1, visibility: 'visible' } : { height: 0, opacity: 0, transitionEnd: { visibility: 'hidden' } }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="overflow-hidden"
      >
        <p className="max-w-xl pb-8 text-lg">{item.description}</p>
      </motion.div>
    </Reveal>
  )
}

export default function Process() {
  const { processSection } = useSettings()
  const steps = useList('process')
  const [openIndex, setOpenIndex] = useState(0)
  if (!steps.length) return null
  return (
    <section id="process" className="page-width section-space grid lg:grid-cols-[2fr_3fr] gap-12 lg:gap-14 items-start">
      <div className="lg:sticky lg:top-32">
        <SectionHeading {...processSection} />
        <a href="#contact" className="text-link mt-6">Start with a consultation</a>
      </div>
      <ol className="border-t border-gold/50">
        {steps.map((item, i) => (
          <Step
            key={item.id}
            item={item}
            number={i + 1}
            open={openIndex === i}
            onToggle={() => setOpenIndex(openIndex === i ? null : i)}
          />
        ))}
      </ol>
    </section>
  )
}
