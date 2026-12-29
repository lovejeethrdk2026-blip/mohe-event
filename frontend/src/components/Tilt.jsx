import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'

const SPRING = { stiffness: 180, damping: 20 }
const MAX = 9 // degrees

/** Leans towards the mouse, like a photo print held in the hand. Touch screens keep it flat. */
export default function Tilt({ children, className = '' }) {
  const reduceMotion = useReducedMotion()
  const rotateX = useSpring(useMotionValue(0), SPRING)
  const rotateY = useSpring(useMotionValue(0), SPRING)

  const onPointerMove = (e) => {
    if (reduceMotion || e.pointerType !== 'mouse') return
    // currentTarget is the outer box, which doesn't move, so the lean stays steady.
    const box = e.currentTarget.getBoundingClientRect()
    rotateY.set(((e.clientX - box.left) / box.width - 0.5) * 2 * MAX)
    rotateX.set(((e.clientY - box.top) / box.height - 0.5) * -2 * MAX)
  }
  const onPointerLeave = () => {
    rotateX.set(0)
    rotateY.set(0)
  }

  return (
    <div className={className} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      <motion.div className="w-full h-full" style={{ rotateX, rotateY, transformPerspective: 900 }}>
        {children}
      </motion.div>
    </div>
  )
}
