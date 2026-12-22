/**
 * Seasonal storefront campaigns.
 *
 * The December Mega Sale end date drives the Flash Deals countdown. If the
 * admin sets a `promo_banner` end date in site_settings, that date is used
 * instead (see FlashDeals). Nothing here invents prices or stock.
 */
export const DECEMBER_CAMPAIGN_END = '2026-12-31T23:59:59+03:00'

export type CampaignCta = { label: string; href: string }

export type Campaign = {
  id: string
  eyebrow: string
  titleTop: string
  titleBottom: string
  text: string
  primary: CampaignCta
  secondary: CampaignCta
  image: string
  mobileImage?: string
  decoration?: string
  accent: string
  glow: string
}

export const CAMPAIGNS: Campaign[] = [
  {
    id: 'december-mega-sale',
    eyebrow: 'DECEMBER MEGA SALE 2026',
    titleTop: 'UPGRADE YOUR WORLD.',
    titleBottom: 'END-OF-YEAR DEALS.',
    text: 'Discover exceptional deals on computers, gaming equipment and essential technology.',
    primary: { label: 'EXPLORE HOLIDAY DEALS', href: '#flash-deals' },
    secondary: { label: 'DISCOVER NEW ARRIVALS', href: '#new-arrivals' },
    image: '/img/hero/holiday-mega.jpg',
    mobileImage: '/img/hero/holiday-mobile.jpg',
    decoration: '/img/hero/christmas-tree.webp',
    accent: '#f8920e',
    glow: 'rgba(248,146,14,0.32)',
  },
  {
    id: 'upgrade-season',
    eyebrow: 'UPGRADE SEASON',
    titleTop: 'BUILT FOR WHAT',
    titleBottom: 'COMES NEXT.',
    text: 'Laptops, workstations and displays for work, study and creative teams.',
    primary: { label: 'SHOP COMPUTERS', href: '/shop/computers-systems' },
    secondary: { label: 'VIEW WORKSTATIONS', href: '/shop/computers-systems-workstations' },
    image: '/img/hero/upgrade-season.jpg',
    accent: '#e9b872',
    glow: 'rgba(233,184,114,0.26)',
  },
  {
    id: 'gaming-holiday-deals',
    eyebrow: 'GAMING HOLIDAY DEALS',
    titleTop: 'PLAY MORE.',
    titleBottom: 'PAY LESS THIS SEASON.',
    text: 'Gaming laptops, graphics cards, monitors and peripherals for the holiday break.',
    primary: { label: 'EXPLORE GAMING', href: '#gaming-essentials' },
    secondary: { label: 'SHOP MONITORS', href: '/shop/monitors-peripherals-monitors' },
    image: '/img/hero/holiday-gaming.jpg',
    accent: '#ff7a2f',
    glow: 'rgba(255,92,40,0.28)',
  },
]
