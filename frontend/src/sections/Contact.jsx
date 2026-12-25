import { useState } from 'react'
import { motion } from 'framer-motion'
import { HiPhone, HiMail, HiLocationMarker, HiClock } from 'react-icons/hi'
import SectionHeading from '../components/SectionHeading.jsx'
import MagneticButton from '../components/MagneticButton.jsx'
import SocialLinks from '../components/SocialLinks.jsx'
import { useSettings } from '../context/ContentContext.jsx'

const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`

const FIELDS = [
  { name: 'name', label: 'Full Name', type: 'text' },
  { name: 'phone', label: 'Phone Number', type: 'tel' },
  { name: 'eventType', label: 'Event Type', type: 'text' },
  { name: 'budget', label: 'Budget (Approx.)', type: 'text' },
  { name: 'eventDate', label: 'Event Date', type: 'date' },
]

export default function Contact() {
  const { contact, contactSection } = useSettings()
  const [values, setValues] = useState({})
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)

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
      setSubmitted(true)
    }
  }

  return (
    <section id="contact" className="relative bg-ink section-padding">
      <div className="max-w-7xl mx-auto">
        <SectionHeading
          eyebrow={contactSection.eyebrow}
          title={contactSection.title}
          description={contactSection.description}
        />

        <div className="grid lg:grid-cols-5 gap-12">
          <div className="lg:col-span-3">
            {submitted ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="border border-gold/40 p-10 text-center"
              >
                <h3 className="text-2xl font-medium text-gold mb-2">Thank you, {values.name}.</h3>
                {contactSection.successMessage && (
                  <p className="text-ivory/70">
                    {contactSection.successMessage
                      .replaceAll('{name}', values.name || '')
                      .replaceAll('{phone}', values.phone || '')}
                  </p>
                )}
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-6">
                {FIELDS.map((field) => (
                  <div key={field.name} className="flex flex-col gap-2">
                    <label className="text-xs uppercase tracking-[0.2em] text-ivory/60">{field.label}</label>
                    <input
                      type={field.type}
                      value={values[field.name] || ''}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      className={`bg-transparent border-b py-2 text-ivory gold-ring outline-none transition-colors duration-300 ${
                        errors[field.name] ? 'border-red-400' : 'border-gold/30 focus:border-gold'
                      }`}
                    />
                    {errors[field.name] && (
                      <span className="text-red-400 text-xs">{errors[field.name]}</span>
                    )}
                  </div>
                ))}

                <div className="sm:col-span-2 flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-[0.2em] text-ivory/60">Message</label>
                  <textarea
                    rows={4}
                    value={values.message || ''}
                    onChange={(e) => handleChange('message', e.target.value)}
                    className="bg-transparent border-b border-gold/30 focus:border-gold py-2 text-ivory gold-ring outline-none resize-none transition-colors duration-300"
                  />
                </div>

                <div className="sm:col-span-2 mt-4">
                  <MagneticButton variant="filled" type="submit">
                    {contactSection.submitLabel}
                  </MagneticButton>
                </div>
              </form>
            )}
          </div>

          <div className="lg:col-span-2 flex flex-col gap-6">
            {contact.mapEmbedUrl && (
              <iframe
                src={contact.mapEmbedUrl}
                title={contact.address ? `Map: ${contact.address}` : 'Map'}
                className="border border-gold/20 aspect-[4/3] w-full bg-ink2 grayscale-[30%]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            )}
            <div className="flex flex-col gap-4 text-ivory/75">
              {contact.address && (
                <div className="flex items-start gap-3">
                  <HiLocationMarker className="text-gold text-lg shrink-0 mt-1" />
                  <span className="whitespace-pre-line">{contact.address}</span>
                </div>
              )}
              {contact.phone && (
                <a href={telHref(contact.phone)} className="flex items-center gap-3 hover:text-gold transition-colors" data-cursor-hover>
                  <HiPhone className="text-gold text-lg shrink-0" />
                  <span>{contact.phone}</span>
                </a>
              )}
              {contact.email && (
                <a href={`mailto:${contact.email}`} className="flex items-center gap-3 hover:text-gold transition-colors break-all" data-cursor-hover>
                  <HiMail className="text-gold text-lg shrink-0" />
                  <span>{contact.email}</span>
                </a>
              )}
              {contact.hours && (
                <div className="flex items-center gap-3">
                  <HiClock className="text-gold text-lg shrink-0" />
                  <span>{contact.hours}</span>
                </div>
              )}
            </div>
            <SocialLinks className="mt-2" />
          </div>
        </div>
      </div>
    </section>
  )
}
