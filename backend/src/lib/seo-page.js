// What search engines and link previews read from the website's HTML: the
// title and description, link-preview tags (Open Graph), the business details
// in Google's format (JSON-LD), and the page's text. The website's React app
// replaces the page text when it starts, so visitors see the normal site.
//
// No dependencies on purpose: the backend uses it to build the page live on
// each request (when it serves the website itself), and the website build
// uses it to write the same into frontend/dist (see frontend/seo-plugin.js).

/** Link-preview picture and logo, served by the website from frontend/public/brand/. */
export const SHARE_IMAGE = { path: '/brand/share.jpg', width: 1200, height: 630 }
export const LOGO_IMAGE = '/brand/logo-512.png'

// index.html marks the parts this file fills in.
const HEAD = ['<!--seo:head-->', '<!--/seo:head-->']
const BODY = ['<!--seo:body-->', '<!--/seo:body-->']

const SOCIAL_NAMES = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  youtube: 'YouTube',
  whatsapp: 'WhatsApp',
  linkedin: 'LinkedIn',
  x: 'X (Twitter)',
  pinterest: 'Pinterest',
  website: 'Website',
}

export function escapeHtml(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
}
const esc = escapeHtml

/** "https://example.com/" → "https://example.com". Anything that is not an http(s) address → "". */
export function cleanSiteUrl(value) {
  try {
    const u = new URL(String(value || '').trim())
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return ''
    u.hash = ''
    u.search = ''
    return u.toString().replace(/\/+$/, '')
  } catch {
    return ''
  }
}

/** The website's address: the admin's "Website address" setting, else `fallback`. */
export function resolveSiteUrl(data, fallback) {
  return cleanSiteUrl(data?.settings?.seo?.siteUrl) || cleanSiteUrl(fallback)
}

const isAbsolute = (url) => /^https?:\/\//i.test(url)

/** A stored image path ("/photos/x.jpg") as an address, using `base` for paths on the backend. */
function imageSrc(src, base) {
  if (!src) return ''
  if (isAbsolute(src)) return src
  if (src.startsWith('//')) return `https:${src}`
  return `${base || ''}${src.startsWith('/') ? '' : '/'}${src}`
}

const oneLine = (text) => String(text ?? '').replace(/\s*\n\s*/g, ' ').trim()
/** A multi-line address on one line: "Char Khamba\nJodhpur" → "Char Khamba, Jodhpur". */
const addressLine = (text) =>
  String(text ?? '')
    .split(/\s*\n\s*/)
    .filter(Boolean)
    .join(', ')
const splitList = (text) =>
  String(text ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

function context(data, { siteUrl: fallbackUrl, assetBase, year } = {}) {
  const settings = data?.settings || {}
  const group = (name) => settings[name] || {}
  const list = (name) => (Array.isArray(data?.collections?.[name]) ? data.collections[name] : [])
  const siteUrl = resolveSiteUrl(data, fallbackUrl)
  const base = cleanSiteUrl(assetBase)
  const absolute = (src) => {
    const url = imageSrc(src, base || siteUrl)
    return isAbsolute(url) ? url : ''
  }
  return {
    siteUrl,
    year: year || new Date().getFullYear(),
    brand: group('brand'),
    seo: group('seo'),
    contact: group('contact'),
    hero: group('hero'),
    about: group('about'),
    sections: {
      services: group('servicesSection'),
      portfolio: group('portfolioSection'),
      whyUs: group('whyUsSection'),
      process: group('processSection'),
      testimonials: group('testimonialsSection'),
      contact: group('contactSection'),
    },
    lists: {
      socials: list('socials').filter((s) => s?.url),
      stats: list('stats'),
      services: list('services'),
      whyUs: list('whyUs'),
      process: list('process'),
      testimonials: list('testimonials'),
    },
    siteImages: data?.siteImages || {},
    gallery: Array.isArray(data?.gallery) ? data.gallery : [],
    src: (s) => imageSrc(s, base),
    absolute,
    updatedAt: data?.updatedAt || '',
  }
}

/** "+91 90792 41499" → "+919079241499" for tel: links. */
const telHref = (phone) => `tel:${String(phone).replace(/[^\d+]/g, '')}`

/** Latitude/longitude from a Google Maps embed address, when it has them. */
function geoFromMap(embedUrl) {
  const m = /!2d(-?\d{1,3}(?:\.\d+)?)!3d(-?\d{1,2}(?:\.\d+)?)/.exec(String(embedUrl || ''))
  return m ? { '@type': 'GeoCoordinates', latitude: Number(m[2]), longitude: Number(m[1]) } : undefined
}

function structuredData(ctx) {
  const { siteUrl, brand, seo, contact, lists } = ctx
  const id = (name) => (siteUrl ? `${siteUrl}/#${name}` : undefined)
  const parent = oneLine(brand.parent).replace(/^a\s+unit\s+of\s+/i, '')
  const images = [siteUrl && `${siteUrl}${SHARE_IMAGE.path}`, ctx.absolute(ctx.siteImages.hero?.src)].filter(Boolean)

  const business = {
    '@type': 'LocalBusiness',
    '@id': id('business'),
    name: brand.name,
    slogan: brand.tagline || undefined,
    description: brand.metaDescription || undefined,
    url: siteUrl ? `${siteUrl}/` : undefined,
    logo: siteUrl ? `${siteUrl}${LOGO_IMAGE}` : undefined,
    image: images.length ? images : undefined,
    telephone: contact.phone || undefined,
    email: contact.email || undefined,
    address:
      contact.address || seo.city
        ? {
            '@type': 'PostalAddress',
            streetAddress: addressLine(contact.address) || undefined,
            addressLocality: seo.city || undefined,
            addressRegion: seo.region || undefined,
            postalCode: seo.postalCode || undefined,
            addressCountry: 'IN',
          }
        : undefined,
    geo: geoFromMap(contact.mapEmbedUrl),
    areaServed: splitList(seo.areaServed).length ? splitList(seo.areaServed) : undefined,
    // Profiles that belong to the business (a WhatsApp chat link is not a profile).
    sameAs: lists.socials.filter((s) => s.platform !== 'whatsapp').map((s) => s.url),
    parentOrganization: parent ? { '@type': 'Organization', name: parent } : undefined,
    hasOfferCatalog: lists.services.length
      ? {
          '@type': 'OfferCatalog',
          name: ctx.sections.services.title || 'Services',
          itemListElement: lists.services.map((s) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: s.title, description: s.description || undefined },
          })),
        }
      : undefined,
  }
  if (!business.sameAs.length) delete business.sameAs

  const website = {
    '@type': 'WebSite',
    '@id': id('website'),
    url: siteUrl ? `${siteUrl}/` : undefined,
    name: brand.name,
    publisher: siteUrl ? { '@id': id('business') } : undefined,
  }

  // Escaped so that no text from the admin can end the <script> element early.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [business, website] })
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function renderHead(ctx) {
  const { brand, siteUrl } = ctx
  const title = brand.pageTitle || brand.name || ''
  const description = oneLine(brand.metaDescription)
  const shareImage = siteUrl ? `${siteUrl}${SHARE_IMAGE.path}` : ''
  const meta = (attr, key, value) => (value ? `<meta ${attr}="${key}" content="${esc(value)}" />` : '')

  return [
    `<title>${esc(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'robots', 'index, follow, max-image-preview:large'),
    siteUrl && `<link rel="canonical" href="${esc(siteUrl)}/" />`,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', brand.name),
    meta('property', 'og:locale', 'en_IN'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    siteUrl && meta('property', 'og:url', `${siteUrl}/`),
    shareImage && meta('property', 'og:image', shareImage),
    shareImage && meta('property', 'og:image:width', String(SHARE_IMAGE.width)),
    shareImage && meta('property', 'og:image:height', String(SHARE_IMAGE.height)),
    shareImage && meta('property', 'og:image:alt', `${brand.name} logo`),
    meta('name', 'twitter:card', shareImage ? 'summary_large_image' : 'summary'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    shareImage && meta('name', 'twitter:image', shareImage),
    `<script type="application/ld+json">${structuredData(ctx)}</script>`,
  ]
    .filter(Boolean)
    .map((line) => `    ${line}`)
    .join('\n')
}

function sectionHeading(s, tag = 'h2') {
  return [
    s.eyebrow && `<p class="seo-eyebrow">${esc(s.eyebrow)}</p>`,
    `<${tag}>${esc(oneLine(s.title))}</${tag}>`,
    s.description && `<p>${esc(s.description)}</p>`,
  ]
    .filter(Boolean)
    .join('\n')
}

function renderBody(ctx) {
  const { brand, contact, hero, about, sections, lists } = ctx
  // Inside <noscript>: crawlers and browsers without JavaScript get the photos, but normal
  // browsers don't download them while the app is starting (the app shows its own copies).
  const img = (src, alt) =>
    src ? `<noscript><img src="${esc(ctx.src(src))}" alt="${esc(alt)}" loading="lazy" decoding="async" /></noscript>` : ''
  const nav = [
    ['#about', 'About'],
    ['#services', 'Services'],
    ['#portfolio', 'Portfolio'],
    ['#process', 'Process'],
    ['#testimonials', 'Testimonials'],
    ['#contact', 'Contact'],
  ]

  const out = []
  out.push(`<div class="seo-page">`)
  out.push(`<header>
<a href="#home"><img src="/brand/logo-horizontal.webp" alt="${esc(brand.name)}" width="771" height="180" /></a>
<nav aria-label="Main"><ul>${nav.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul></nav>
</header>`)
  out.push('<main>')

  out.push(`<section id="home">
${hero.eyebrow ? `<p class="seo-eyebrow">${esc(hero.eyebrow)}</p>` : ''}
<h1>${esc([hero.title, hero.highlight].filter(Boolean).join(' '))}</h1>
${hero.subtitle ? `<p>${esc(hero.subtitle)}</p>` : ''}
<p><a href="#contact">${esc(hero.primaryButton || 'Contact us')}</a></p>
</section>`)

  out.push(`<section id="about">
${about.eyebrow ? `<p class="seo-eyebrow">${esc(about.eyebrow)}</p>` : ''}
<h2>${esc(oneLine([about.title, about.highlight].filter(Boolean).join(' ')))}</h2>
${img(ctx.siteImages.about?.src, ctx.siteImages.about?.alt || '')}
${about.quote ? `<blockquote>${esc(about.quote)}</blockquote>` : ''}
${about.body ? `<p>${esc(about.body)}</p>` : ''}
${
  lists.stats.length
    ? `<ul>${lists.stats.map((s) => `<li><strong>${esc(`${s.value ?? ''}${s.suffix || ''}`)}</strong> ${esc(s.label)}</li>`).join('')}</ul>`
    : ''
}
</section>`)

  out.push(`<section id="services">
${sectionHeading(sections.services)}
<ul>${lists.services.map((s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.description)}</p></li>`).join('\n')}</ul>
</section>`)

  if (ctx.gallery.length) {
    out.push(`<section id="portfolio">
${sectionHeading(sections.portfolio)}
<ul class="seo-gallery">${ctx.gallery.map((g) => `<li>${img(g.src, g.alt || '')}</li>`).join('\n')}</ul>
</section>`)
  }

  if (lists.whyUs.length) {
    out.push(`<section>
${sectionHeading(sections.whyUs)}
<ul>${lists.whyUs.map((s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.description)}</p></li>`).join('\n')}</ul>
</section>`)
  }

  if (lists.process.length) {
    out.push(`<section id="process">
${sectionHeading(sections.process)}
<ol>${lists.process.map((s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.description)}</p></li>`).join('\n')}</ol>
</section>`)
  }

  if (lists.testimonials.length) {
    out.push(`<section id="testimonials">
${sectionHeading(sections.testimonials)}
${lists.testimonials
  .map(
    (t) => `<figure><blockquote>${esc(t.quote)}</blockquote><figcaption>${esc(t.name)}${t.event ? `, ${esc(t.event)}` : ''}</figcaption></figure>`,
  )
  .join('\n')}
</section>`)
  }

  const contactLines = [
    contact.address && esc(addressLine(contact.address)),
    contact.phone && `<a href="${esc(telHref(contact.phone))}">${esc(contact.phone)}</a>`,
    contact.email && `<a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>`,
    contact.hours && esc(contact.hours),
  ].filter(Boolean)
  out.push(`<section id="contact">
${sectionHeading(sections.contact)}
${contactLines.length ? `<address>${contactLines.join('<br />\n')}</address>` : ''}
</section>`)

  out.push('</main>')
  out.push(`<footer>
${brand.tagline ? `<p>${esc(brand.tagline)}</p>` : ''}
${brand.parent ? `<p>${esc(brand.parent)}</p>` : ''}
${
  lists.socials.length
    ? `<ul>${lists.socials
        .map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(SOCIAL_NAMES[s.platform] || s.platform)}</a></li>`)
        .join('')}</ul>`
    : ''
}
<p>&copy; ${ctx.year} ${esc(brand.name)}.</p>
</footer>`)
  out.push('</div>')
  return out.join('\n')
}

function replaceBetween(html, [start, end], inner) {
  const a = html.indexOf(start)
  const b = a === -1 ? -1 : html.indexOf(end, a + start.length)
  if (b === -1) throw new Error(`index.html is missing the ${start} … ${end} markers`)
  return `${html.slice(0, a + start.length)}\n${inner}\n${html.slice(b)}`
}

/**
 * Fill the marked parts of the website's index.html with `data` (the site
 * content: settings, collections, siteImages, gallery).
 *   siteUrl    fallback website address when the admin has not set one
 *   assetBase  address of the backend, for uploaded photos ("" when it is the same site)
 */
export function renderPage(template, data, options = {}) {
  const ctx = context(data, options)
  return replaceBetween(replaceBetween(template, HEAD, renderHead(ctx)), BODY, renderBody(ctx))
}

export function robotsTxt(siteUrl) {
  const url = cleanSiteUrl(siteUrl)
  return `User-agent: *\nAllow: /\n${url ? `\nSitemap: ${url}/sitemap.xml\n` : ''}`
}

/** Sitemap with the homepage and its photos. Null without a website address (sitemaps need full addresses). */
export function sitemapXml(data, options = {}) {
  const ctx = context(data, options)
  if (!ctx.siteUrl) return null
  const photos = [
    ...['hero', 'about'].map((key) => ctx.siteImages[key]?.src),
    ...ctx.gallery.map((g) => g.src),
  ]
    .map(ctx.absolute)
    .filter((url, i, all) => url && all.indexOf(url) === i)
  const lastmod = /^\d{4}-\d{2}-\d{2}/.exec(ctx.updatedAt)?.[0]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${esc(ctx.siteUrl)}/</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}
${photos.map((url) => `    <image:image><image:loc>${esc(url)}</image:loc></image:image>`).join('\n')}
  </url>
</urlset>
`
}
