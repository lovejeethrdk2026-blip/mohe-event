import { NAV_LINKS } from '../data/content.js'
import { useSettings, useList } from '../context/ContentContext.jsx'
import SocialLinks from '../components/SocialLinks.jsx'

export default function Footer() {
  const { brand, contact } = useSettings()
  const services = useList('services')

  return (
    <footer className="relative bg-ink border-t border-gold/15 pt-16 pb-8 px-6 sm:px-10 lg:px-16">
      <div className="max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-12">
        <div className="flex flex-col gap-4">
          <img src="/brand/logo-footer.webp" alt={brand.name} width="560" height="437" loading="lazy" className="w-32 h-auto" />
          {brand.tagline && <p className="font-script italic text-gold text-lg">{brand.tagline}</p>}
          {brand.parent && <p className="text-ivory/50 text-sm">{brand.parent}</p>}
        </div>

        <div className="flex flex-col gap-3">
          <h4 className="text-xs uppercase tracking-[0.25em] text-gold mb-2">Quick Links</h4>
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="text-ivory/60 hover:text-gold transition-colors text-sm">
              {link.label}
            </a>
          ))}
        </div>

        {services.length > 0 && (
          <div className="flex flex-col gap-3">
            <h4 className="text-xs uppercase tracking-[0.25em] text-gold mb-2">Services</h4>
            {services.slice(0, 6).map((s) => (
              <span key={s.id} className="text-ivory/60 text-sm">{s.title}</span>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-3">
          <h4 className="text-xs uppercase tracking-[0.25em] text-gold mb-2">Contact</h4>
          {contact.address && <span className="text-ivory/60 text-sm whitespace-pre-line">{contact.address}</span>}
          {contact.phone && (
            <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className="text-ivory/60 hover:text-gold transition-colors text-sm">
              {contact.phone}
            </a>
          )}
          {contact.email && (
            <a href={`mailto:${contact.email}`} className="text-ivory/60 hover:text-gold transition-colors text-sm break-all">
              {contact.email}
            </a>
          )}
          <SocialLinks className="mt-3" />
        </div>
      </div>

      <div className="divider-gold my-10 max-w-7xl mx-auto" />

      <p className="text-center text-ivory/40 text-xs">
        &copy; {new Date().getFullYear()} {brand.name}. All rights reserved.{brand.parent ? ` ${brand.parent}.` : ''}
      </p>
    </footer>
  )
}
