import { useEffect, useState } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'

/** Only for a mouse (not touch screens), and not when the visitor asked for less motion. */
function wantsCursor() {
  return (
    window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export default function LuxuryCursor() {
  const [enabled] = useState(wantsCursor)
  return enabled ? <Cursor /> : null
}

function Cursor() {
  // Motion values move the cursor without re-rendering React on every mouse move.
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const glowX = useSpring(x, { damping: 30, stiffness: 200, mass: 0.5 })
  const glowY = useSpring(y, { damping: 30, stiffness: 200, mass: 0.5 })
  const dotX = useSpring(x, { damping: 40, stiffness: 600 })
  const dotY = useSpring(y, { damping: 40, stiffness: 600 })
  const ringX = useSpring(x, { damping: 25, stiffness: 250 })
  const ringY = useSpring(y, { damping: 25, stiffness: 250 })
  const [hovering, setHovering] = useState(false)

  useEffect(() => {
    document.documentElement.classList.add('luxury-cursor')
    return () => document.documentElement.classList.remove('luxury-cursor')
  }, [])

  useEffect(() => {
    const onMove = (e) => {
      x.set(e.clientX)
      y.set(e.clientY)
    }
    const onOver = (e) => setHovering(!!e.target.closest?.('a, button, [data-cursor-hover]'))
    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('mouseover', onOver, { passive: true })
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseover', onOver)
    }
  }, [x, y])

  // Centre each shape on the pointer.
  const glowLeft = useTransform(glowX, (v) => v - 120)
  const glowTop = useTransform(glowY, (v) => v - 120)
  const dotLeft = useTransform(dotX, (v) => v - 4)
  const dotTop = useTransform(dotY, (v) => v - 4)
  const ringLeft = useTransform(ringX, (v) => v - 16)
  const ringTop = useTransform(ringY, (v) => v - 16)

  return (
    <div className="pointer-events-none fixed inset-0 z-[999]" aria-hidden>
      {/* glow */}
      <motion.div
        className="absolute rounded-full"
        style={{
          x: glowLeft,
          y: glowTop,
          width: 240,
          height: 240,
          background: 'radial-gradient(circle, rgba(212,175,55,0.10) 0%, transparent 70%)',
        }}
      />
      {/* dot */}
      <motion.div className="absolute rounded-full bg-gold" style={{ x: dotLeft, y: dotTop, width: 8, height: 8 }} />
      {/* ring: grows over links and buttons (scaled, so it stays centred) */}
      <motion.div
        className="absolute rounded-full border border-gold"
        style={{ x: ringLeft, y: ringTop, width: 32, height: 32 }}
        animate={{ scale: hovering ? 52 / 32 : 1, opacity: hovering ? 0.9 : 0.5 }}
        transition={{ type: 'spring', damping: 25, stiffness: 250 }}
      />
    </div>
  )
}
