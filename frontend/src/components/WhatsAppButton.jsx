import { FaWhatsapp } from 'react-icons/fa'
import { useSettings, useList } from '../context/ContentContext.jsx'
import { enquiryNumber, whatsAppUrl } from '../lib/whatsapp.js'

/** Stays in the bottom right corner, also over the phone menu (z-40). The photo viewer covers it. */
export default function WhatsAppButton() {
  const { brand, contact } = useSettings()
  const number = enquiryNumber(useList('socials'), contact.phone)
  if (!number) return null
  return (
    <a
      href={whatsAppUrl(number, `Hello ${brand.name}, I would like to enquire about an event.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed z-[45] right-[calc(1.25rem+env(safe-area-inset-right))] bottom-[calc(1.25rem+env(safe-area-inset-bottom))] sm:right-8 sm:bottom-8 grid place-items-center w-14 h-14 rounded-full bg-[#1DA851] text-white text-3xl ring-2 ring-paper transition-colors duration-200 hover:bg-[#168441] focus-visible:outline-umber"
    >
      <FaWhatsapp aria-hidden />
    </a>
  )
}
