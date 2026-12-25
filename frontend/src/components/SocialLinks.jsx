import { FaInstagram, FaFacebookF, FaYoutube, FaWhatsapp, FaLinkedinIn, FaPinterestP, FaGlobe } from 'react-icons/fa'
import { FaXTwitter } from 'react-icons/fa6'
import { useList } from '../context/ContentContext.jsx'

const PLATFORMS = {
  instagram: { icon: FaInstagram, label: 'Instagram' },
  facebook: { icon: FaFacebookF, label: 'Facebook' },
  youtube: { icon: FaYoutube, label: 'YouTube' },
  whatsapp: { icon: FaWhatsapp, label: 'WhatsApp' },
  linkedin: { icon: FaLinkedinIn, label: 'LinkedIn' },
  x: { icon: FaXTwitter, label: 'X' },
  pinterest: { icon: FaPinterestP, label: 'Pinterest' },
  website: { icon: FaGlobe, label: 'Website' },
}

/** Social media icons from the admin's "Social media links" list. Links without an address are skipped. */
export default function SocialLinks({ className = '' }) {
  const links = useList('socials').filter((s) => s.url && PLATFORMS[s.platform])
  if (!links.length) return null
  return (
    <div className={`flex flex-wrap gap-4 text-gold text-lg ${className}`}>
      {links.map((s) => {
        const { icon: Icon, label } = PLATFORMS[s.platform]
        return (
          <a
            key={s.id}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            title={label}
            className="hover:text-ivory transition-colors"
            data-cursor-hover
          >
            <Icon />
          </a>
        )
      })}
    </div>
  )
}
