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
    title: 'Holiday deals on laptops & desktops',
    subtitle: 'Checked machines, priced in KES — ready for work, study and play.',
    badge: 'Christmas',
    discount: 'Up to 20% off',
    image: '/img/gaming-laptop.jpg',
    link: '#marketplace',
    endDate: '',
  },
  {
    title: 'Business laptops for the whole team',
    subtitle: 'Reliable workstations with warranty, delivery and collection in Nairobi.',
    badge: 'B2B',
    discount: 'Bulk savings',
    image: '/img/business-laptop.jpg',
    link: '#marketplace',
    endDate: '',
  },
  {
    title: 'Ultrabooks that go anywhere',
    subtitle: 'Light, fast and built for students and professionals on the move.',
    badge: 'New arrivals',
    discount: 'Student friendly',
    image: '/img/ultrabook.jpg',
    link: '#marketplace',
    endDate: '',
  },
  {
    title: 'Gaming desktops under the tree',
    subtitle: 'High-refresh rigs and GPUs for the holidays — assembled and tested.',
    badge: 'Gaming',
    discount: 'Season offer',
    image: '/img/gaming-desktop.jpg',
    link: '#marketplace',
    endDate: '',
  },
  {
    title: 'Workstations for creators',
    subtitle: 'Powerful builds for design, engineering and content production.',
    badge: 'Pro',
    discount: 'Bundle deals',
    image: '/img/workstation.jpg',
    link: '#marketplace',
    endDate: '',
  },
  {
    title: 'Monitors & accessories on offer',
    subtitle: 'Complete your setup with gaming monitors, peripherals and parts.',
    badge: 'Accessories',
    discount: 'Combo pricing',
    image: '/img/monitor-gaming.jpg',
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
