// Storefront category tree.
// One source of truth for the navigation menu, the product filters and the
// database seed (supabase/migrations/0013_taxonomy.sql keeps the same names).
// A product can carry more than one subcategory, e.g. a gaming headset sits in
// "Speakers & Headsets" and in "Gaming Accessories".

export type Subcategory = { name: string; slug: string }
export type CategoryGroup = { name: string; slug: string; subs: Subcategory[] }

export const TAXONOMY: CategoryGroup[] = [
  {
    name: 'Computers & Systems', slug: 'computers-systems',
    subs: [
      { name: 'Laptops', slug: 'computers-systems-laptops' },
      { name: 'Desktop PCs', slug: 'computers-systems-desktop-pcs' },
      { name: 'All-in-One PCs', slug: 'computers-systems-all-in-one-pcs' },
      { name: 'Workstations', slug: 'computers-systems-workstations' },
      { name: 'Mini-PCs', slug: 'computers-systems-mini-pcs' },
    ],
  },
  {
    name: 'PC Components & Parts', slug: 'pc-components',
    subs: [
      { name: 'Processors (CPUs)', slug: 'pc-components-processors' },
      { name: 'Motherboards', slug: 'pc-components-motherboards' },
      { name: 'Memory (RAM)', slug: 'pc-components-memory' },
      { name: 'Graphics Cards (GPUs)', slug: 'pc-components-graphics-cards' },
      { name: 'Power Supplies (PSUs)', slug: 'pc-components-power-supplies' },
      { name: 'Computer Cases', slug: 'pc-components-cases' },
      { name: 'Cooling & Fans', slug: 'pc-components-cooling' },
    ],
  },
  {
    name: 'Storage Devices', slug: 'storage-devices',
    subs: [
      { name: 'Internal SSDs & HDDs', slug: 'storage-devices-internal' },
      { name: 'External Hard Drives & SSDs', slug: 'storage-devices-external' },
      { name: 'USB Flash Drives', slug: 'storage-devices-usb-flash' },
      { name: 'Memory Cards', slug: 'storage-devices-memory-cards' },
    ],
  },
  {
    name: 'Monitors & Peripherals', slug: 'monitors-peripherals',
    subs: [
      { name: 'Monitors', slug: 'monitors-peripherals-monitors' },
      { name: 'Keyboards & Mice', slug: 'monitors-peripherals-keyboards-mice' },
      { name: 'Webcams', slug: 'monitors-peripherals-webcams' },
      { name: 'Speakers & Headsets', slug: 'monitors-peripherals-speakers-headsets' },
      { name: 'Projectors', slug: 'monitors-peripherals-projectors' },
    ],
  },
  {
    name: 'Cables & Accessories', slug: 'cables-accessories',
    subs: [
      { name: 'HDMI, DisplayPort & VGA Cables', slug: 'cables-accessories-display' },
      { name: 'USB Cables, Hubs & Docks', slug: 'cables-accessories-usb' },
      { name: 'Laptop Bags & Sleeves', slug: 'cables-accessories-bags' },
      { name: 'Laptop Stands & Cooling Pads', slug: 'cables-accessories-stands' },
      { name: 'Power Protection (UPS & Surge Protectors)', slug: 'cables-accessories-power' },
      { name: 'Cleaning & Maintenance', slug: 'cables-accessories-cleaning' },
    ],
  },
  {
    name: 'Networking', slug: 'networking',
    subs: [
      { name: 'Wi-Fi Routers & Modems', slug: 'networking-routers-modems' },
      { name: 'Network Switches & Access Points', slug: 'networking-switches' },
      { name: 'Ethernet Cables & Network Cards', slug: 'networking-ethernet' },
    ],
  },
  {
    name: 'Printers & Office Equipment', slug: 'printers-office',
    subs: [
      { name: 'Printers & Scanners', slug: 'printers-office-printers-scanners' },
      { name: 'Ink & Toner Cartridges', slug: 'printers-office-ink-toner' },
      { name: 'Printing Paper & Office Supplies', slug: 'printers-office-paper-supplies' },
    ],
  },
  {
    name: 'Software & Mobile Tech', slug: 'software-mobile',
    subs: [
      { name: 'Operating Systems & Office Software', slug: 'software-mobile-os-office' },
      { name: 'Antivirus & Security', slug: 'software-mobile-antivirus' },
      { name: 'Smartphones & Tablets', slug: 'software-mobile-smartphones-tablets' },
      { name: 'Power Banks & Phone Accessories', slug: 'software-mobile-power-banks' },
      { name: 'Gaming Accessories', slug: 'software-mobile-gaming' },
    ],
  },
]

export const GROUP_NAMES = TAXONOMY.map(g => g.name)

/** Old flat `products.category` text -> subcategory name. Used only as a fallback. */
export const LEGACY_CATEGORY_SUB: Record<string, string> = {
  'Laptops': 'Laptops',
  'Desktops': 'Desktop PCs',
  'Printers': 'Printers & Scanners',
  'Photocopiers': 'Printers & Scanners',
  'Components': 'Memory (RAM)',
  'Accessories': 'Keyboards & Mice',
  'Networking': 'Wi-Fi Routers & Modems',
}

export function groupOf(name: string){ return TAXONOMY.find(g => g.name === name) }
export function groupForSub(sub: string){ return TAXONOMY.find(g => g.subs.some(s => s.name === sub)) }
export function groupBySlug(slug: string){ return TAXONOMY.find(g => g.slug === slug) }
export function subBySlug(slug: string){
  for (const group of TAXONOMY) {
    const sub = group.subs.find(s => s.slug === slug)
    if (sub) return { group, sub }
  }
  return null
}
