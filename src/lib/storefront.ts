import { LEGACY_CATEGORY_SUB, groupForSub } from '../data/taxonomy'

/** Shape shared by the catalogue products returned from /api/products. */
export type StoreProduct = {
  id: number
  name: string
  brand: string
  category: string
  price: number
  original_price: number | null
  condition: string
  processor: string
  ram: string
  storage: string
  graphics: string
  availability: string
  stock: number
  is_featured: boolean
  image: string
  images?: string[]
  rating: number
  warranty_months: number
  description: string
  sku?: string
  subcategories?: string[]
  variants?: { id: number | string; label: string; price: number }[]
  [key: string]: unknown
}

/** Shorter display names for the taxonomy groups, used in the header and tiles. */
export const NAV_LABELS: Record<string, string> = {
  'Computers & Systems': 'Computers & Laptops',
  'PC Components & Parts': 'Components',
  'Storage Devices': 'Storage',
  'Monitors & Peripherals': 'Monitors & Peripherals',
  'Cables & Accessories': 'Accessories',
  'Networking': 'Networking',
  'Printers & Office Equipment': 'Printers & Office',
  'Software & Mobile Tech': 'Software & Mobile',
}

/** Compact labels for medium desktop navigation widths. */
export const SHORT_LABELS: Record<string, string> = {
  'Computers & Systems': 'Computers',
  'PC Components & Parts': 'Components',
  'Storage Devices': 'Storage',
  'Monitors & Peripherals': 'Monitors',
  'Cables & Accessories': 'Accessories',
  'Networking': 'Networking',
  'Printers & Office Equipment': 'Printers',
  'Software & Mobile Tech': 'Software',
}

export function formatKES(n: number) {
  return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(n)
}

export function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function productHref(p: Pick<StoreProduct, 'id' | 'name'>) {
  return `/product/${slugify(p.name + '-' + p.id)}`
}

/** Subcategories of a product: the database array when present, else the legacy map. */
export function productSubs(p: StoreProduct): string[] {
  const list = p.subcategories
  if (Array.isArray(list) && list.length) return list
  const legacy = LEGACY_CATEGORY_SUB[p.category]
  return legacy ? [legacy] : []
}

export function productInGroup(p: StoreProduct, group: string): boolean {
  if (p.category === group) return true
  return productSubs(p).some((s) => groupForSub(s)?.name === group)
}

/** Genuine discount only when the original price is a higher previous price. */
export function discountPercent(p: Pick<StoreProduct, 'price' | 'original_price'>): number {
  if (!p.original_price || p.original_price <= p.price || p.original_price <= 0) return 0
  return Math.round(((p.original_price - p.price) / p.original_price) * 100)
}

export function isOutOfStock(p: Pick<StoreProduct, 'stock' | 'availability'>): boolean {
  return p.stock <= 0 || p.availability === 'Out of stock'
}

const COMPUTER_SUBS = ['Laptops', 'Desktop PCs', 'All-in-One PCs', 'Workstations', 'Mini-PCs']
const PART_SUBS = [
  'Processors (CPUs)', 'Motherboards', 'Memory (RAM)', 'Graphics Cards (GPUs)',
  'Power Supplies (PSUs)', 'Computer Cases', 'Cooling & Fans',
  'Internal SSDs & HDDs', 'External Hard Drives & SSDs', 'Monitors',
]
const GAMING_RE = /\b(rtx|gtx|radeon|arc)\b/i

/** Short, relevant specification chips for technology products. */
export function specChips(p: StoreProduct): string[] {
  const subs = productSubs(p)
  const chips: string[] = []
  const add = (v?: string) => {
    const t = (v || '').trim()
    if (t && !chips.includes(t)) chips.push(t)
  }

  if (subs.some((s) => COMPUTER_SUBS.includes(s)) || ['Laptops', 'Desktops'].includes(p.category)) {
    add(p.processor)
    add(p.ram)
    add(p.storage)
    if (GAMING_RE.test(p.graphics || '')) add(p.graphics)
    return chips.slice(0, 3)
  }

  if (subs.some((s) => PART_SUBS.includes(s)) || p.category === 'Components') {
    if (subs.includes('Memory (RAM)')) add(p.ram || p.storage)
    else if (subs.includes('Internal SSDs & HDDs') || subs.includes('External Hard Drives & SSDs')) add(p.storage || p.processor)
    else if (subs.includes('Graphics Cards (GPUs)')) add(p.graphics || p.storage)
    else add(p.processor)
    add(p.graphics)
    add(p.storage)
    add(p.ram)
    return chips.slice(0, 2)
  }

  return []
}

export function isGamingProduct(p: StoreProduct): boolean {
  const subs = productSubs(p)
  if (subs.includes('Gaming Accessories')) return true
  if (/gaming/i.test(p.name)) return true
  if (GAMING_RE.test(p.graphics || '') && subs.some((s) => COMPUTER_SUBS.includes(s))) return true
  return false
}
