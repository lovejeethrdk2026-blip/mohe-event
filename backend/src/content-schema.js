// Describes every editable piece of website text: single-value groups
// ("settings") and editable lists ("collections"). The backend validates
// against it, and the admin app builds its forms from it (GET /api/schema),
// so adding a field here is enough to make it editable.

const text = (label, max, extra = {}) => ({ type: 'text', label, max, ...extra })
const area = (label, max, extra = {}) => ({ type: 'textarea', label, max, rows: 3, ...extra })

const heading = (page, label, help) => ({
  page,
  label,
  help,
  fields: {
    eyebrow: text('Small line above title', 60),
    title: text('Title', 120, { required: true }),
    description: area('Caption under title', 240, { rows: 2 }),
  },
})

// Admin navigation. `tab` is the admin tab the page appears in.
export const PAGES = [
  { id: 'contact', tab: 'contact', label: 'Contact & Social' },
  { id: 'brand', tab: 'text', label: 'Brand & SEO', help: 'Business name, tagline and how the site appears in search results.' },
  { id: 'hero', tab: 'text', label: 'Hero', help: 'The big headline at the top of the homepage.' },
  { id: 'about', tab: 'text', label: 'About & Stats' },
  { id: 'services', tab: 'text', label: 'Services' },
  { id: 'portfolio', tab: 'text', label: 'Portfolio', help: 'Section heading only. Photos are managed in the Gallery tab.' },
  { id: 'why', tab: 'text', label: 'Why Choose Us' },
  { id: 'process', tab: 'text', label: 'Process' },
  { id: 'testimonials', tab: 'text', label: 'Testimonials' },
]

export const SOCIAL_PLATFORMS = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'x', label: 'X (Twitter)' },
  { value: 'pinterest', label: 'Pinterest' },
  { value: 'website', label: 'Other website' },
]

export const SERVICE_ICONS = [
  { value: 'lotus', label: 'Lotus (decor)' },
  { value: 'rings', label: 'Rings (wedding)' },
  { value: 'tray', label: 'Cloche (hospitality)' },
  { value: 'star', label: 'Star (celebrity)' },
  { value: 'sound', label: 'Speaker (light & sound)' },
  { value: 'theme', label: 'Globe (themes)' },
  { value: 'destination', label: 'Map pin (destination)' },
  { value: 'corporate', label: 'Buildings (corporate)' },
]

export const SETTINGS = {
  contact: {
    page: 'contact',
    label: 'Contact details',
    help: 'Shown in the navigation bar, contact section and footer.',
    fields: {
      phone: { type: 'tel', label: 'Phone', max: 30 },
      email: { type: 'email', label: 'Email', max: 120 },
      address: area('Address', 300, { rows: 2 }),
      hours: text('Opening hours', 120, { placeholder: 'e.g. Mon–Sat, 10am–7pm' }),
      mapEmbedUrl: {
        type: 'mapEmbed',
        label: 'Google Map',
        max: 2000,
        help: 'In Google Maps, open your location → Share → Embed a map → Copy HTML, and paste it here. Leave empty to hide the map.',
      },
    },
  },
  contactSection: {
    page: 'contact',
    label: 'Contact section text',
    fields: {
      eyebrow: text('Small line above title', 60),
      title: text('Title', 120, { required: true }),
      description: area('Caption under title', 240, { rows: 2 }),
      submitLabel: text('Form button', 40, { required: true }),
      successMessage: area('Thank-you message', 300, {
        rows: 2,
        help: 'Shown after someone sends the form. {name} and {phone} are replaced with what they typed.',
      }),
    },
  },
  brand: {
    page: 'brand',
    label: 'Brand',
    fields: {
      name: text('Business name', 60, { required: true, help: 'Used in the copyright line and as the logo’s text for search engines and screen readers. The logo picture itself is in frontend/public/brand/.' }),
      tagline: text('Tagline', 120),
      parent: text('Parent company line', 160),
      pageTitle: text('Browser tab title', 120, { help: 'Shown in the browser tab and in Google results.' }),
      metaDescription: area('Search description', 300, { help: 'The short summary Google shows under the title.' }),
    },
  },
  seo: {
    page: 'brand',
    label: 'Google & link previews',
    help: 'Helps Google show the business in local searches and on Maps, and gives links shared on WhatsApp or Facebook a proper preview.',
    fields: {
      siteUrl: {
        type: 'url',
        label: 'Website address',
        max: 200,
        placeholder: 'https://moheevents.com',
        help: 'The address of the live website. Used for Google, link previews and the sitemap. Leave empty until the website is live.',
      },
      city: text('City', 60, { required: true }),
      region: text('State', 60),
      postalCode: text('PIN code', 12),
      areaServed: text('Areas you serve', 300, { help: 'Places where you take events, separated by commas.' }),
    },
  },
  hero: {
    page: 'hero',
    label: 'Hero',
    fields: {
      eyebrow: text('Small line above headline', 80),
      title: text('Headline', 80, { required: true }),
      highlight: text('Highlighted word(s) after headline', 60, { help: 'Shown in shimmering gold italics.' }),
      subtitle: text('Subtitle', 160),
      primaryButton: text('Main button', 40, { required: true }),
      secondaryButton: text('Second button', 40, { required: true }),
    },
  },
  about: {
    page: 'about',
    label: 'About section',
    fields: {
      eyebrow: text('Small line above title', 60),
      title: area('Title', 160, { rows: 2, required: true, help: 'Press Enter for a line break.' }),
      highlight: text('Highlighted words after title', 80),
      quote: area('Quote', 300, { rows: 2 }),
      body: area('Paragraph', 1200, { rows: 6 }),
    },
  },
  servicesSection: heading('services', 'Services section heading'),
  portfolioSection: heading('portfolio', 'Portfolio section heading'),
  whyUsSection: heading('why', 'Why Choose Us section heading'),
  processSection: heading('process', 'Process section heading'),
  testimonialsSection: heading('testimonials', 'Testimonials section heading'),
}

export const COLLECTIONS = {
  socials: {
    page: 'contact',
    label: 'Social media links',
    itemName: 'link',
    max: 12,
    titleField: 'platform',
    subtitleField: 'url',
    help: 'Icons in the contact section and footer. Links without an address are hidden on the website.',
    fields: {
      platform: { type: 'select', label: 'Platform', required: true, options: SOCIAL_PLATFORMS },
      url: { type: 'url', label: 'Link', max: 500, placeholder: 'https://…  (e.g. instagram.com/yourpage)', help: 'Copy the address of your page from the browser.' },
    },
  },
  stats: {
    page: 'about',
    label: 'Stats (counting numbers)',
    itemName: 'stat',
    max: 8,
    titleField: 'label',
    subtitleField: 'value',
    fields: {
      value: { type: 'number', label: 'Number', required: true, min: 0, max: 1000000 },
      suffix: text('After the number', 4, { placeholder: '+ or %' }),
      label: text('Label', 40, { required: true }),
    },
  },
  services: {
    page: 'services',
    label: 'Services',
    itemName: 'service',
    max: 24,
    titleField: 'title',
    subtitleField: 'description',
    help: 'The first six also appear in the footer.',
    fields: {
      title: text('Title', 60, { required: true }),
      description: area('Description', 300),
      icon: { type: 'select', label: 'Icon', required: true, options: SERVICE_ICONS },
    },
  },
  whyUs: {
    page: 'why',
    label: 'Reasons',
    itemName: 'reason',
    max: 12,
    titleField: 'title',
    subtitleField: 'description',
    fields: {
      title: text('Title', 80, { required: true }),
      description: area('Description', 300),
    },
  },
  process: {
    page: 'process',
    label: 'Steps',
    itemName: 'step',
    max: 12,
    titleField: 'title',
    subtitleField: 'description',
    fields: {
      title: text('Step name', 60, { required: true }),
      description: area('Description', 300),
    },
  },
  testimonials: {
    page: 'testimonials',
    label: 'Testimonials',
    itemName: 'testimonial',
    max: 40,
    titleField: 'name',
    subtitleField: 'quote',
    fields: {
      name: text('Client name', 80, { required: true }),
      event: text('Event', 120, { placeholder: 'e.g. Destination Wedding, Udaipur' }),
      rating: { type: 'rating', label: 'Stars', required: true, min: 1, max: 5 },
      quote: area('Quote', 600, { rows: 4, required: true }),
    },
  },
}
