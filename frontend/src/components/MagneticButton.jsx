import { useRef } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'

const SPRING = { stiffness: 150, damping: 12, mass: 0.3 }

export default function MagneticButton({ children, variant = 'filled', onClick, href, type = 'button', className = '' }) {
  const ref = useRef(null)
  // Motion values: the button follows the mouse without re-rendering React on every move.
  const x = useSpring(useMotionValue(0), SPRING)
  const y = useSpring(useMotionValue(0), SPRING)

  const handleMove = (e) => {
    const rect = ref.current.getBoundingClientRect()
    x.set((e.clientX - rect.left - rect.width / 2) * 0.3)
    y.set((e.clientY - rect.top - rect.height / 2) * 0.3)
  }

  const reset = () => {
    x.set(0)
    y.set(0)
  }

  const base =
    'relative inline-flex items-center justify-center gold-ring px-8 py-3.5 font-sans text-sm tracking-[0.18em] uppercase transition-colors duration-300'
  const styles =
    variant === 'filled'
      ? 'bg-gold-gradient text-ink shadow-gold hover:shadow-[0_0_45px_rgba(212,175,55,0.55)]'
      : 'border border-gold text-gold hover:bg-gold hover:text-ink'

  const Tag = href ? 'a' : 'button'

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      style={{ x, y }}
      className="inline-block"
      data-cursor-hover
    >
      <Tag href={href} type={href ? undefined : type} onClick={onClick} className={`${base} ${styles} ${className}`}>
        {children}
      </Tag>
    </motion.div>
  )
}
