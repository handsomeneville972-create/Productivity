/**
 * Page titles and descriptions for search engines and AI crawlers.
 *
 * Google and most AI crawlers read the title and description from the
 * page head. This helper sets them for each route when the page loads,
 * and removes the old values on cleanup so pages do not share one title.
 */

export const SITE_URL = 'https://www.scorptec.shop'
export const SITE_NAME = 'SCORPTEC'

/** Apply SEO tags for the current page. Returns an effect cleanup callback. */
export function applySeoEffect(input: SeoInput = {}): () => void {
  return applySeo(input)
}

/**
 * Full product label without the brand repeated. Most product names already
 * start with the brand ("HP EliteBook 840 G8"), so prefixing the brand field
 * again reads "HP HP EliteBook 840 G8". The server copy of this helper lives
 * in server/handlers/product-meta.js; keep the two in step.
 */
export function productTitle(product: { name?: string; brand?: string } | null | undefined): string {
  const name = String(product?.name || '').trim()
  const brand = String(product?.brand || '').trim()
  if (!name) return brand
  if (!brand) return name
  return name.toLowerCase().startsWith(brand.toLowerCase()) ? name : `${brand} ${name}`
}

/** Standard description line used in the title, meta description and schema. */
export function productPerfLine(product: {
  name?: string
  brand?: string
  processor?: string
  ram?: string
  storage?: string
  graphics?: string
}): string {
  const specs = [product.processor, product.ram, product.storage, product.graphics].filter(Boolean).join(' ')
  return specs
    ? `${productTitle(product)} — ${specs}`.replace(/\s+/g, ' ').trim()
    : productTitle(product)
}

export const DEFAULT_TITLE =
  'SCORPTEC — an association of C. Levi Company | Laptops, Components & IT Services Kenya'
export const DEFAULT_DESCRIPTION =
  'SCORPTEC is an association of C. Levi Company. A marketplace-first platform in Kenya for laptops, desktops, components, peripherals and IT services. Paystack KES, bulk quotations, live inventory, delivery, warranty.'
export const DEFAULT_IMAGE = `${SITE_URL}/scorptec-logo.png`

const TITLE_SUFFIX = ' | SCORPTEC, an association of C. Levi Company'

function setMeta(attr: string, key: string, content: string) {
  if (!content) return
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

/**
 * Remove the server-injected product tags (see server/handlers/product-meta.js).
 * The server puts the product title, description and schema in the raw HTML so
 * crawlers without JavaScript can read them. When the page unloads, or when the
 * app sets its own tags, those copies must go or the page would carry two
 * titles, two descriptions and duplicate schema.
 */
function clearServerMeta() {
  document.head.querySelectorAll('[data-server-meta]').forEach((el) => el.remove())
  document.head.querySelectorAll('script[data-product-schema], script[data-breadcrumb-schema]').forEach((el) => el.remove())
}

function setTitle(title: string) {
  document.title = title
  setMeta('property', 'og:title', title)
  setMeta('name', 'twitter:title', title)
}

function setDescription(description: string) {
  setMeta('name', 'description', description)
  setMeta('property', 'og:description', description)
  setMeta('name', 'twitter:description', description)
}

function setCanonical(path: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`)
}

export type SeoInput = {
  title?: string
  description?: string
  path?: string
  image?: string
}

/**
 * Set the page title, description, share image and address for this page.
 * Returns a cleanup function that restores the site defaults.
 */
export function applySeo({ title, description, path, image }: SeoInput = {}): () => void {
  // Drop any server-injected product tags first so there is only one set.
  clearServerMeta()
  const fullTitle = title
    ? (title.includes('SCORPTEC') ? title : `${title}${TITLE_SUFFIX}`)
    : DEFAULT_TITLE
  setTitle(fullTitle)
  if (description) setDescription(description)
  if (path) setCanonical(path)
  if (image) {
    setMeta('property', 'og:image', image.startsWith('http') ? image : `${SITE_URL}${image.startsWith('/') ? image : `/${image}`}`)
    setMeta('name', 'twitter:image', image.startsWith('http') ? image : `${SITE_URL}${image.startsWith('/') ? image : `/${image}`}`)
  }
  return () => {
    clearServerMeta()
    setTitle(DEFAULT_TITLE)
    setDescription(DEFAULT_DESCRIPTION)
    setCanonical('/')
    setMeta('property', 'og:image', DEFAULT_IMAGE)
    setMeta('name', 'twitter:image', DEFAULT_IMAGE)
  }
}

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}
