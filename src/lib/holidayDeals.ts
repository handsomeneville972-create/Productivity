export type DealSlide = {
  title: string
  subtitle: string
  badge: string
  discount: string
  image: string
  link: string
  endDate: string
}

export const DEFAULT_DEALS: DealSlide[] = [
  {
    title: 'Holiday deals',
    subtitle: 'Checked laptops and desktops, priced in KES.',
    badge: 'Christmas',
    discount: 'Up to 20% off',
    image: '/img/hero/slide-1.webp',
    link: '#marketplace',
    endDate: '',
  },
  {
    title: 'New Year stock',
    subtitle: 'Machines ready to ship this week.',
    badge: 'New Year',
    discount: 'Fresh arrivals',
    image: '/img/hero/slide-2.webp',
    link: '#marketplace',
    endDate: '',
  },
  {
    title: 'Work and study kits',
    subtitle: 'RAM, SSDs and accessories on offer.',
    badge: 'Deal',
    discount: 'Bundle savings',
    image: '/img/hero/slide-3.webp',
    link: '#marketplace',
    endDate: '',
  },
]

function todayStamp() {
  const today = new Date()
  const m = String(today.getMonth() + 1).padStart(2, '0')
  const d = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${m}-${d}`
}

export function slideIsCurrent(slide: DealSlide) {
  if (!slide.endDate) return true
  return slide.endDate >= todayStamp()
}

function asSlide(raw: unknown): DealSlide {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    title: String(r.title || '').trim(),
    subtitle: String(r.subtitle || '').trim(),
    badge: String(r.badge || '').trim(),
    discount: String(r.discount || '').trim(),
    image: String(r.image || '').trim(),
    link: String(r.link || '').trim(),
    endDate: String(r.endDate || '').trim(),
  }
}

/** Custom slides when the banner is on and at least one deal is still in date. Otherwise null, so the shop uses the built-in holiday set. */
export function normalizePromo(value: unknown): DealSlide[] | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  if (v.active === false) return null
  const source = Array.isArray(v.slides) && v.slides.length
    ? v.slides
    : (v.title || v.image ? [v] : [])
  const slides = source
    .slice(0, 6)
    .map(asSlide)
    .filter((s) => (s.title || s.image) && slideIsCurrent(s))
  return slides.length ? slides : null
}
