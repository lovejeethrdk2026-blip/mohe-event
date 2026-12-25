import { useEffect, useRef } from 'react'

/** One soft gold dot with its glow, drawn once and then copied for every particle (much cheaper than canvas shadowBlur). */
function makeSprite() {
  const size = 32
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = size
  const ctx = sprite.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255, 232, 160, 1)')
  g.addColorStop(0.18, 'rgba(212, 175, 55, 1)')
  g.addColorStop(0.4, 'rgba(212, 175, 55, 0.35)')
  g.addColorStop(1, 'rgba(212, 175, 55, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return sprite
}

/**
 * Floating gold particles. Only animates while visible on screen and while
 * the tab is open; with "reduce motion" turned on it shows still particles.
 */
export default function ParticleField({ count = 60, className = '' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const sprite = makeSprite()
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Fewer particles on small screens.
    const total = window.innerWidth < 768 ? Math.ceil(count * 0.5) : count
    let particles = []
    let raf = 0
    let onScreen = true

    const resize = () => {
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
    }

    const init = () => {
      resize()
      particles = Array.from({ length: total }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: (Math.random() * 1.8 + 0.4) * 5, // glow diameter
        speedY: Math.random() * 0.4 + 0.1,
        drift: Math.random() * 0.4 - 0.2,
        alpha: Math.random() * 0.6 + 0.2,
      }))
    }

    const paint = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const p of particles) {
        ctx.globalAlpha = p.alpha
        ctx.drawImage(sprite, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
      }
      ctx.globalAlpha = 1
    }

    const step = () => {
      for (const p of particles) {
        p.y -= p.speedY
        p.x += p.drift
        if (p.y < -10) {
          p.y = canvas.height + 10
          p.x = Math.random() * canvas.width
        }
      }
      paint()
      raf = requestAnimationFrame(step)
    }

    const start = () => {
      if (!raf && onScreen && !document.hidden && !reduceMotion) raf = requestAnimationFrame(step)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }

    init()
    paint()
    start()

    // Pause while scrolled out of view or while the tab is in the background.
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (onScreen) start()
      else stop()
    })
    observer.observe(canvas)
    const onVisibility = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVisibility)
    const onResize = () => {
      init()
      paint()
    }
    window.addEventListener('resize', onResize)

    return () => {
      stop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', onResize)
    }
  }, [count])

  return <canvas ref={canvasRef} aria-hidden className={`absolute inset-0 w-full h-full pointer-events-none ${className}`} />
}
