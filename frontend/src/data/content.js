// Everything editable here is managed in the admin app and loaded from the
// backend. The values below are only fallbacks, used when the backend can't
// be reached. They mirror backend/src/defaults.js.

export const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Portfolio', href: '#portfolio' },
  { label: 'Process', href: '#process' },
  { label: 'Testimonials', href: '#testimonials' },
  { label: 'Contact', href: '#contact' },
]

// ---------- text fallbacks (copy of backend/src/defaults.js) ----------

export const FALLBACK_SETTINGS = {
  contact: {
    phone: '+91 9079241499',
    email: 'moheevents@gmail.com',
    address: 'Char Khamba, Near SBI Bank, Nagaur Road, Jodhpur',
    hours: '',
    mapEmbedUrl: '',
  },
  contactSection: {
    eyebrow: "Let's Begin",
    title: 'Tell Us About Your Celebration',
    description: 'A short conversation today, a timeless memory tomorrow.',
    submitLabel: 'Send Enquiry',
    successMessage: 'Our planning team will reach out to {phone} shortly to begin designing your celebration.',
  },
  brand: {
    name: 'Mohe Events',
    tagline: 'We Design Memories',
    parent: 'A Unit of New Gehlot Tent Palace (NGTP)',
    pageTitle: 'Mohe Events | Luxury Wedding & Event Management, Jodhpur',
    metaDescription:
      'Mohe Events — We Design Memories. Luxury wedding planning, decor, and event management in Jodhpur, Rajasthan. A unit of New Gehlot Tent Palace (NGTP).',
  },
  hero: {
    eyebrow: 'Mohe Events · Jodhpur',
    title: 'Crafting Extraordinary',
    highlight: 'Celebrations',
    subtitle: 'Where Luxury Meets Perfection',
    primaryButton: 'Book Consultation',
    secondaryButton: 'View Portfolio',
  },
  about: {
    eyebrow: 'About Mohe Events',
    title: 'We don\u2019t just plan events,\nwe craft',
    highlight: 'timeless experiences.',
    quote: 'At Mohe Events, we don\u2019t just plan events, we create timeless experiences.',
    body:
      'From exquisite d\u00e9cor to flawless planning, every detail is designed with passion and purpose \u2014 turning your dream celebration into a beautiful reality. A Unit of New Gehlot Tent Palace (NGTP), we bring generations of craftsmanship to every wedding and event we touch.',
  },
  servicesSection: {
    eyebrow: 'What We Offer',
    title: 'Services Crafted for Royal Celebrations',
    description: 'Every offering designed to remove a worry, and add a memory.',
  },
  portfolioSection: {
    eyebrow: 'Our Portfolio',
    title: "Moments We've Designed",
    description: 'A glimpse into celebrations crafted with care, light, and gold.',
  },
  whyUsSection: {
    eyebrow: 'Why Mohe Events',
    title: 'Trusted to Hold Your Most Precious Day',
    description: 'Six reasons families across Rajasthan place their celebration in our hands.',
  },
  processSection: {
    eyebrow: 'How We Work',
    title: 'A Journey, Planned in Five Steps',
    description: 'Order matters here \u2014 each step builds the trust the next one needs.',
  },
  testimonialsSection: {
    eyebrow: 'Kind Words',
    title: 'Stories from Our Celebrations',
    description: '',
  },
}

export const FALLBACK_COLLECTIONS = {
  socials: [
    { platform: 'instagram', url: 'https://www.instagram.com/mohe.events?knvt=djdzZm9qYm5rbHph' },
    { platform: 'facebook', url: '' },
    { platform: 'youtube', url: '' },
    { platform: 'whatsapp', url: 'https://wa.me/919079241499' },
  ],
  stats: [
    { value: 500, suffix: '+', label: 'Events Designed' },
    { value: 100, suffix: '+', label: 'Weddings Crafted' },
    { value: 50, suffix: '+', label: 'Corporate Events' },
    { value: 100, suffix: '%', label: 'Client Satisfaction' },
  ],
  services: [
    { title: 'Wedding Decor', icon: 'lotus', description: 'Opulent florals, drapery, and lighting concepts tailored to your story \u2014 from mandap to mehfil.' },
    { title: 'Wedding Planning', icon: 'rings', description: 'End-to-end planning across every ceremony, vendor, and timeline, so every detail arrives on cue.' },
    { title: 'Hospitality Management', icon: 'tray', description: 'Guest experience curated to royal standards \u2014 stay, travel, and reception, handled with grace.' },
    { title: 'Celebrity Night', icon: 'star', description: 'Headline performances and curated entertainment, produced with the precision of a world stage.' },
    { title: 'Light & Sound', icon: 'sound', description: 'Cinematic lighting design and acoustics that turn a venue into a living, breathing atmosphere.' },
    { title: 'Theme Based Decor', icon: 'theme', description: 'Immersive theme worlds \u2014 heritage, destination, or contemporary \u2014 built down to the last detail.' },
    { title: 'Destination Weddings', icon: 'destination', description: 'Palaces, forts, and resorts across Rajasthan and beyond, planned with seamless logistics.' },
    { title: 'Corporate Events', icon: 'corporate', description: 'Brand launches, conferences, and galas executed with polish, precision, and presence.' },
  ],
  whyUs: [
    { title: 'Personalized Planning', description: 'Every celebration is designed around your story, not a template.' },
    { title: 'Luxury Decor Concepts', description: 'Bespoke design language drawn from royal Rajasthani craft and modern elegance.' },
    { title: 'End-to-End Management', description: 'One team, one accountability, from first call to final farewell.' },
    { title: 'Professional Team', description: 'Seasoned planners, designers, and coordinators trained for high-stakes events.' },
    { title: 'Creative Execution', description: 'Concepts brought to life with precision, taste, and theatrical timing.' },
    { title: 'Seamless Coordination', description: 'Vendors, venues, and schedules orchestrated without a single visible seam.' },
  ],
  process: [
    { title: 'Consultation', description: 'We listen first \u2014 your story, your guests, your vision for the celebration.' },
    { title: 'Planning', description: 'A detailed roadmap of vendors, budget, and timeline, built around your priorities.' },
    { title: 'Design', description: 'Mood boards, decor concepts, and spatial design crafted to your theme.' },
    { title: 'Execution', description: 'Our team manages every vendor and moment on-ground, so you don\u2019t have to.' },
    { title: 'Celebration', description: 'You arrive as a guest at your own event \u2014 we handle everything else.' },
  ],
  testimonials: [
    { name: 'Rhea & Aryan Kapoor', event: 'Destination Wedding, Udaipur', rating: 5, quote: 'Mohe Events turned three days into a film we still can\u2019t believe we lived. Every detail felt considered.' },
    { name: 'Vikram Singh Rathore', event: 'Corporate Gala, Jodhpur', rating: 5, quote: 'Flawless coordination from start to finish. Our brand has never looked this elevated at an event.' },
    { name: 'Ananya & Dev Mehta', event: 'Wedding Decor & Planning', rating: 5, quote: 'They didn\u2019t just decorate a venue, they designed an emotion. Our families are still talking about it.' },
    { name: 'Priya Bhandari', event: 'Celebrity Night, Sangeet', rating: 5, quote: 'The lighting, the sound, the stage \u2014 it felt like a concert built just for our family.' },
  ],
}

// Fallback images, used only when the backend can't be reached.
// The live images are managed in the separate admin app (../admin).
export const SITE_IMAGES = {
  hero: {
    key: 'hero',
    src: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=2000&auto=format&fit=crop',
    alt: 'Luxury wedding mandap decorated with flowers and warm light',
  },
  about: {
    key: 'about',
    src: 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?q=80&w=1200&auto=format&fit=crop',
    alt: 'Indian wedding ritual decorated with marigold flowers',
  },
  testimonials: {
    key: 'testimonials',
    src: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=1600&auto=format&fit=crop',
    alt: '',
  },
}

export const PORTFOLIO_IMAGES = [
  { src: 'https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=1200&auto=format&fit=crop', alt: 'Royal mandap decor with floral drapes', tall: true },
  { src: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=1200&auto=format&fit=crop', alt: 'Candlelit luxury reception tablescape' },
  { src: 'https://images.unsplash.com/photo-1530023367847-a683933f4172?q=80&w=1200&auto=format&fit=crop', alt: 'Bride and groom at golden hour' },
  { src: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?q=80&w=1200&auto=format&fit=crop', alt: 'Elegant fairy-lit wedding mandap', tall: true },
  { src: 'https://images.unsplash.com/photo-1606800052052-a08af7148866?q=80&w=1200&auto=format&fit=crop', alt: 'Luxury stage with floral backdrop' },
  { src: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1200&auto=format&fit=crop', alt: 'Destination wedding venue at dusk' },
  { src: 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?q=80&w=1200&auto=format&fit=crop', alt: 'Indian wedding rituals with marigold decor', tall: true },
  { src: 'https://images.unsplash.com/photo-1606490194859-07c18c9f0968?q=80&w=1200&auto=format&fit=crop', alt: 'Lounge seating at a luxury celebration' },
]
