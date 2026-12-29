import { useEffect, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion, useScroll, useSpring } from 'framer-motion'
import { HiOutlineMenuAlt4, HiX } from 'react-icons/hi'
import { NAV_LINKS } from '../data/content.js'
import { useSettings } from '../context/ContentContext.jsx'

// On wide screens the logo already leads home and the button leads to the contact form.
const BAR_LINKS = NAV_LINKS.filter((l) => l.href !== '#home' && l.href !== '#contact')

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 32, restDelta: 0.001 })
  const { brand, contact } = useSettings()

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    // The menu only exists below 1280px: close it when the window grows past that.
    const wide = window.matchMedia('(min-width: 1280px)')
    const onWide = () => wide.matches && setOpen(false)
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    wide.addEventListener('change', onWide)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', onWide)
    }
  }, [open])

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 h-20 bg-paper">
        <div className="h-full px-5 sm:px-8 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
          <div>
            <nav aria-label="Main" className="hidden xl:block">
              <ul className="flex items-center gap-6">
                {BAR_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="caps py-2 underline decoration-transparent decoration-1 underline-offset-[6px] transition-colors duration-200 hover:decoration-gold"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <button
              type="button"
              className="xl:hidden -ml-2 grid place-items-center w-11 h-11 text-2xl"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              {open ? <HiX /> : <HiOutlineMenuAlt4 />}
            </button>
          </div>

          <a href="#home" onClick={() => setOpen(false)} aria-label={`${brand.name}, back to top`}>
            <img src="/brand/logo-horizontal.webp" alt={brand.name} width="771" height="180" className="h-7 min-[360px]:h-9 sm:h-12 w-auto" />
          </a>

          {/* Phones: a plain link, so the logo keeps the centre. Wider screens: the full button. */}
          <a href="#contact" onClick={() => setOpen(false)} className="text-link justify-self-end !py-3 sm:hidden">
            Enquire
          </a>
          <a href="#contact" onClick={() => setOpen(false)} className="btn justify-self-end !hidden sm:!inline-flex">
            Enquire
          </a>
        </div>
        {/* How far down the page the visitor is */}
        <motion.div aria-hidden style={{ scaleX: progress }} className="absolute inset-x-0 bottom-0 h-0.5 bg-gold origin-left" />
      </header>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label="Main"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 top-20 bottom-0 z-40 bg-paper overflow-y-auto xl:hidden"
          >
            <div className="page-width min-h-full flex flex-col justify-between gap-10 pt-8 pb-24">
              <ul>
                {NAV_LINKS.map((link, i) => (
                  <motion.li
                    key={link.href}
                    initial={reduceMotion ? false : { opacity: 0, rotateX: -70, transformPerspective: 800 }}
                    animate={{ opacity: 1, rotateX: 0 }}
                    transition={{ duration: 0.5, delay: 0.05 * i, ease: [0.22, 1, 0.36, 1] }}
                    className="border-b border-gold/40 origin-top"
                  >
                    <a href={link.href} onClick={() => setOpen(false)} className="block py-3 font-display text-3xl hover:text-bronze">
                      {link.label}
                    </a>
                  </motion.li>
                ))}
              </ul>
              <div className="flex flex-col items-center gap-3">
                <a href="#contact" onClick={() => setOpen(false)} className="btn w-full">
                  Enquire
                </a>
                {contact.phone && (
                  <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className="text-link">
                    Call {contact.phone}
                  </a>
                )}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  )
}
