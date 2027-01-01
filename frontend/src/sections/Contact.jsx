import { useState } from 'react'
import { HiPhone, HiMail, HiLocationMarker, HiClock } from 'react-icons/hi'
import SectionHeading from '../components/SectionHeading.jsx'
import Depth from '../components/Depth.jsx'
import Photo from '../components/Photo.jsx'
import SocialLinks from '../components/SocialLinks.jsx'
import { useSettings, useGallery, useList } from '../context/ContentContext.jsx'
import { api } from '../lib/api.js'
import { enquiryNumber, whatsAppUrl } from '../lib/whatsapp.js'

const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`

const FIELDS = [
  { name: 'name', label: 'Full name', type: 'text', autoComplete: 'name', required: true },
  { name: 'phone', label: 'Phone number', type: 'tel', autoComplete: 'tel', required: true },
  { name: 'eventType', label: 'Event type', type: 'text', required: true, wide: true },
  { name: 'eventDate', label: 'Event date', type: 'date' },
  { name: 'budget', label: 'Approximate budget', type: 'text' },
]

/** "2027-02-14" → "14 February 2027" */
const readableDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

/** The enquiry as a WhatsApp message; fields left empty are skipped. */
function enquiryText(values, brandName) {
  const lines = [...FIELDS, { name: 'message', label: 'Message' }].flatMap(({ name, label }) => {
    const value = values[name]?.trim()
    return value ? [`*${label}:* ${name === 'eventDate' ? readableDate(value) : value}`] : []
  })
  return [`Hello ${brandName}, I would like to enquire about an event.`, '', ...lines].join('\n')
}

export default function Contact() {
  const { brand, contact, contactSection } = useSettings()
  const number = enquiryNumber(useList('socials'), contact.phone)
  const { images } = useGallery()
  const photo = images[2]
  const [values, setValues] = useState({})
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [emailed, setEmailed] = useState(false)
  const enquiryUrl = whatsAppUrl(number, enquiryText(values, brand.name))

  const handleChange = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }))
    setErrors((e) => ({ ...e, [name]: '' }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const nextErrors = {}
    if (!values.name?.trim()) nextErrors.name = 'Please share your name'
    if (!values.phone?.trim()) nextErrors.phone = 'Please share a phone number'
    if (!values.eventType?.trim()) nextErrors.eventType = 'Tell us the occasion'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) {
      // Opened directly in the click, so browsers don't treat it as an unwanted pop-up.
      window.open(enquiryUrl, '_blank', 'noopener')
      setSubmitted(true)
      // Also sent by email. If that fails, WhatsApp is still the way to reach us.
      setEmailed(false)
      api.sendEnquiry(values).then(() => setEmailed(true), () => {})
    }
  }

  return (
    <section id="contact" className="page-width section-space grid lg:grid-cols-[2fr_3fr] gap-12 lg:gap-14">
      <div className="flex flex-col gap-8 order-last lg:order-first">
        {contact.mapEmbedUrl ? (
          <iframe
            src={contact.mapEmbedUrl}
            title={contact.address ? `Map: ${contact.address}` : 'Map'}
            className="w-full aspect-[4/3] lg:aspect-auto lg:grow lg:min-h-[24rem] bg-champagne"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        ) : (
          photo && (
            <Depth className="aspect-[4/3] lg:aspect-auto lg:grow lg:min-h-[24rem]">
              <Photo src={photo.src} alt={photo.alt} sizes="(min-width: 1024px) 38vw, 92vw" className="absolute inset-0 w-full h-full" />
            </Depth>
          )
        )}
        <address className="not-italic flex flex-col gap-3">
          {contact.address && (
            <span className="flex items-start gap-3">
              <HiLocationMarker aria-hidden className="text-gold text-xl shrink-0 mt-1" />
              <span className="whitespace-pre-line">{contact.address}</span>
            </span>
          )}
          {contact.phone && (
            <a href={telHref(contact.phone)} className="flex items-center gap-3 transition-colors duration-200 hover:text-bronze">
              <HiPhone aria-hidden className="text-gold text-xl shrink-0" />
              {contact.phone}
            </a>
          )}
          {contact.email && (
            <a href={`mailto:${contact.email}`} className="flex items-center gap-3 break-all transition-colors duration-200 hover:text-bronze">
              <HiMail aria-hidden className="text-gold text-xl shrink-0" />
              {contact.email}
            </a>
          )}
          {contact.hours && (
            <span className="flex items-center gap-3">
              <HiClock aria-hidden className="text-gold text-xl shrink-0" />
              {contact.hours}
            </span>
          )}
          <SocialLinks className="-ml-3 text-bronze" />
        </address>
      </div>

      <div>
        <SectionHeading {...contactSection} />
        {submitted ? (
          <div role="status" className="mt-10 bg-champagne p-8 sm:p-12">
            <h3 className="text-3xl mb-3">Thank you, {values.name}.</h3>
            <p className="text-lg mb-3">
              {emailed
                ? 'We have received your enquiry. You can also send it in WhatsApp to chat with us.'
                : 'Your enquiry is ready in WhatsApp. Press send there so it reaches us.'}
            </p>
            {contactSection.successMessage && (
              <p className="text-lg">
                {contactSection.successMessage
                  .replaceAll('{name}', values.name || '')
                  .replaceAll('{phone}', values.phone || '')}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 mt-8">
              <a href={enquiryUrl} target="_blank" rel="noopener noreferrer" className="btn">Open WhatsApp again</a>
              <button type="button" onClick={() => setSubmitted(false)} className="text-link">Edit enquiry</button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="grid sm:grid-cols-2 gap-6 mt-10">
            {FIELDS.map((field) => {
              const id = `contact-${field.name}`
              const error = errors[field.name]
              return (
                <div key={field.name} className={`flex flex-col gap-2 ${field.wide ? 'sm:col-span-2' : ''}`}>
                  <label htmlFor={id}>
                    {field.label}
                    {field.required && ' (required)'}
                  </label>
                  <input
                    id={id}
                    type={field.type}
                    autoComplete={field.autoComplete}
                    required={field.required}
                    value={values[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={`field ${error ? '!border-red-700' : ''}`}
                  />
                  {error && <p id={`${id}-error`} className="text-red-700 text-base">{error}</p>}
                </div>
              )
            })}
            <div className="sm:col-span-2 flex flex-col gap-2">
              <label htmlFor="contact-message">Message</label>
              <textarea
                id="contact-message"
                rows={5}
                value={values.message || ''}
                onChange={(e) => handleChange('message', e.target.value)}
                className="field resize-y"
              />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="btn">{contactSection.submitLabel}</button>
              <p className="mt-3">Sends us your details and opens WhatsApp with them filled in.</p>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}
