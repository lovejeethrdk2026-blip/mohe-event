import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'

/**
 * Its content starts leaning back, a little further away, and stands up as it is scrolled into view.
 * The outer box never moves, so the layout and the menu's links stay exact.
 */
export default function Depth({ children, className = '', tilt = 22 }) {
  const ref = useRef(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.4'] })
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })
  const rotateX = useTransform(progress, [0, 1], [tilt, 0])
  const scale = useTransform(progress, [0, 1], [0.88, 1])

  return (
    <div ref={ref} className={`relative ${className}`}>
      <motion.div
        className="w-full h-full"
        style={reduceMotion ? undefined : { rotateX, scale, transformPerspective: 1200, transformOrigin: '50% 100%' }}
      >
        {children}
      </motion.div>
    </div>
  )
}
