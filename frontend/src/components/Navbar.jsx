import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { HiMenu, HiX } from 'react-icons/hi'
import { NAV_LINKS } from '../data/content.js'
import { useSettings } from '../context/ContentContext.jsx'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { brand, contact } = useSettings()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="fixed top-0 inset-x-0 z-50 py-6"
      >
        {/* Same look as at the top of the page, with no box or border. Once scrolled, a soft dark
            fade behind it keeps the links readable over the page. */}
        <div
          aria-hidden
          className={`absolute inset-x-0 top-0 -bottom-6 bg-gradient-to-b from-ink/90 via-ink/60 to-transparent pointer-events-none transition-opacity duration-500 ${
            scrolled ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <nav className="relative flex items-center justify-between gap-6 px-6 sm:px-10 lg:px-12 xl:px-16">
          <a href="#home" className="shrink-0 block" aria-label={`${brand.name} — home`} data-cursor-hover>
            <img
              src="/brand/logo-horizontal.webp"
              alt={brand.name}
              width="771"
              height="180"
              className="w-auto h-9 sm:h-10 lg:h-9 xl:h-11"
            />
          </a>

          <ul className="hidden lg:flex items-center gap-6 xl:gap-10 font-sans text-xs uppercase tracking-[0.16em] xl:tracking-[0.2em]">
            {NAV_LINKS.map((link) => (
              <li key={link.href} className="relative group">
                <a href={link.href} className="text-ivory/85 hover:text-gold transition-colors" data-cursor-hover>
                  {link.label}
                </a>
                <span className="absolute -bottom-2 left-0 w-0 h-px bg-gold group-hover:w-full transition-all duration-300" />
              </li>
            ))}
          </ul>

          {contact.phone ? (
            <a
              href="#contact"
              className="hidden xl:inline-flex shrink-0 whitespace-nowrap border border-gold text-gold px-6 py-2 text-xs uppercase tracking-[0.2em] hover:bg-gold hover:text-ink transition-all duration-300"
              data-cursor-hover
            >
              {contact.phone}
            </a>
          ) : (
            <span className="hidden xl:block" />
          )}

          <button
            className="lg:hidden text-gold text-2xl gold-ring"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {open ? <HiX /> : <HiMenu />}
          </button>
        </nav>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-ink/98 backdrop-blur-xl flex flex-col items-center justify-center gap-8 lg:hidden"
          >
            {NAV_LINKS.map((link, i) => (
              <motion.a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
                className="font-display text-3xl text-ivory hover:text-gold transition-colors"
              >
                {link.label}
              </motion.a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
