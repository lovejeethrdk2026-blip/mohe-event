import { motion } from 'framer-motion'

export default function SectionHeading({ eyebrow, title, description, align = 'center' }) {
  const alignment = align === 'center' ? 'items-center text-center mx-auto' : 'items-start text-left'

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-100px' }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className={`flex flex-col gap-4 max-w-2xl ${alignment} mb-16`}
    >
      {eyebrow && (
        <span className="font-sans text-xs sm:text-sm uppercase tracking-[0.3em] text-gold">
          {eyebrow}
        </span>
      )}
      <h2 className="text-4xl sm:text-5xl md:text-6xl font-medium text-ivory leading-[1.1]">
        {title}
      </h2>
      <div className="w-16 h-px bg-gold" />
      {description && (
        <p className="font-script text-lg sm:text-xl text-ivory/70 italic">{description}</p>
      )}
    </motion.div>
  )
}
