import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useScrollAnimations() {
  useEffect(() => {
    const fadeUps = gsap.utils.toArray('[data-gsap="fade-up"]')
    const ctxs = fadeUps.map((el) =>
      gsap.fromTo(
        el,
        { opacity: 0, y: 60 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%' },
        }
      )
    )

    return () => {
      ctxs.forEach((c) => c.scrollTrigger && c.scrollTrigger.kill())
      ScrollTrigger.getAll().forEach((t) => t.kill())
    }
  }, [])
}
