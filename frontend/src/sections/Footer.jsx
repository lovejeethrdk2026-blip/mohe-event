import { NAV_LINKS } from '../data/content.js'
import { useSettings, useList } from '../context/ContentContext.jsx'
import SocialLinks from '../components/SocialLinks.jsx'

const LINK = 'inline-block py-1 underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-200 hover:decoration-paper'

export default function Footer() {
  const { brand, contact } = useSettings()
  const services = useList('services')

  return (
    <footer className="bg-bronze text-paper pt-16 pb-24 lg:pb-8 selection:bg-paper selection:text-umber">
      <div className="page-width grid sm:grid-cols-2 lg:grid-cols-[1fr_1.4fr_1fr] gap-12">
        <div className="sm:col-span-2 lg:col-span-1 lg:order-2 flex flex-col items-center text-center">
          <span aria-hidden className="monogram w-32" />
          <p className="font-display text-3xl mt-5">{brand.name}</p>
          {brand.tagline && <p className="font-script text-3xl mt-1">{brand.tagline}</p>}
          <address className="not-italic mt-6 flex flex-col items-center">
            {contact.address && <span className="whitespace-pre-line max-w-xs">{contact.address}</span>}
            {contact.phone && <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className={LINK}>{contact.phone}</a>}
            {contact.email && <a href={`mailto:${contact.email}`} className={`${LINK} break-all`}>{contact.email}</a>}
          </address>
          <SocialLinks className="mt-4 justify-center" />
        </div>

        {services.length > 0 && (
          <div className="lg:order-1">
            <h2 className="text-2xl mb-3">Services</h2>
            <ul>
              {services.map((s) => (
                <li key={s.id}><a href="#services" className={LINK}>{s.title}</a></li>
              ))}
            </ul>
          </div>
        )}

        <nav aria-label="Footer" className="lg:order-3 lg:text-right">
          <h2 className="text-2xl mb-3">Explore</h2>
          <ul>
            {NAV_LINKS.map((link) => (
              <li key={link.href}><a href={link.href} className={LINK}>{link.label}</a></li>
            ))}
          </ul>
        </nav>
      </div>

      <p className="page-width mt-14 text-center text-base">
        &copy; {new Date().getFullYear()} {brand.name}. All rights reserved.{brand.parent ? ` ${brand.parent}.` : ''}{' '}
        <a href="/privacy.html" className={LINK}>Privacy Policy</a>
      </p>
    </footer>
  )
}
