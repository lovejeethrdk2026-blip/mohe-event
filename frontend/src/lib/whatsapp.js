/** Digits of a phone number with country code; a plain 10-digit number is taken as Indian. */
function toWhatsAppNumber(phone) {
  const digits = String(phone || '').replace(/\D/g, '').replace(/^0+/, '')
  return digits.length === 10 ? `91${digits}` : digits
}

/** The number in a WhatsApp link: wa.me/<number> or api.whatsapp.com/send?phone=<number>. */
function numberFromLink(url) {
  return /(?:wa\.me\/|[?&]phone=)\+?(\d{8,15})/.exec(url || '')?.[1] || ''
}

/** Where enquiries go: the WhatsApp link from the admin's social links, else the contact phone number. */
export function enquiryNumber(socials, phone) {
  return numberFromLink(socials.find((s) => s.platform === 'whatsapp')?.url) || toWhatsAppNumber(phone)
}

export function whatsAppUrl(number, text) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}
