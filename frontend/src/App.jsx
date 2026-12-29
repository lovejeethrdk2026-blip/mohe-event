import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import Loader from './components/Loader.jsx'
import Navbar from './components/Navbar.jsx'
import WhatsAppButton from './components/WhatsAppButton.jsx'
import Hero from './sections/Hero.jsx'
import About from './sections/About.jsx'
import Services from './sections/Services.jsx'
import Portfolio from './sections/Portfolio.jsx'
import WhyChooseUs from './sections/WhyChooseUs.jsx'
import Process from './sections/Process.jsx'
import Testimonials from './sections/Testimonials.jsx'
import Contact from './sections/Contact.jsx'
import Footer from './sections/Footer.jsx'
import { useScrollAnimations } from './animations/useScrollAnimations.js'
import { ContentProvider } from './context/ContentContext.jsx'

const INTRO_SEEN = 'mohe:intro-seen'

/**
 * The intro plays once per visit (browser tab session), not on every page load.
 * Search engine robots never get it: it only delays the page for them.
 */
function shouldPlayIntro() {
  if (/googlebot|google-inspectiontool|bingbot|yandexbot|baiduspider|duckduckbot|applebot|slurp|crawler|spider/i.test(navigator.userAgent)) return false
  try {
    return !sessionStorage.getItem(INTRO_SEEN)
  } catch {
    return true // storage blocked: play it
  }
}

export default function App() {
  const [loading, setLoading] = useState(shouldPlayIntro)
  const [opened, setOpened] = useState(!loading) // the intro card has started to open
  const [heroReady, setHeroReady] = useState(false)
  const onOpen = useCallback(() => setOpened(true), [])
  const onDone = useCallback(() => setLoading(false), [])
  const onHeroReady = useCallback(() => setHeroReady(true), [])
  useScrollAnimations()

  // The plain logo splash from index.html is replaced by the app (or the intro) before the first paint.
  useLayoutEffect(() => {
    document.getElementById('boot-splash')?.remove()
  }, [])

  useEffect(() => {
    if (!loading) return
    try {
      sessionStorage.setItem(INTRO_SEEN, '1')
    } catch {
      // storage blocked: the intro simply plays again next time
    }
  }, [loading])

  return (
    <ContentProvider>
      {loading && <Loader ready={heroReady} onOpen={onOpen} onDone={onDone} />}
      <Navbar />
      <main>
        <Hero opened={opened} onReady={onHeroReady} />
        <About />
        <Services />
        <Portfolio />
        <WhyChooseUs />
        <Process />
        <Testimonials />
        <Contact />
      </main>
      <Footer />
      <WhatsAppButton />
    </ContentProvider>
  )
}
