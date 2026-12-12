/**
 * Contact details, split by service line.
 *
 * Products, IT services and repairs use the shop line.
 * Website and portfolio work use the studio line.
 * Keep this file as the only place these details live.
 */

export type Contact = {
  whatsapp: string        // digits only, for wa.me links
  whatsappDisplay: string // readable form
  email: string
}

export const STORE_CONTACT: Contact = {
  whatsapp: '254721113717',
  whatsappDisplay: '+254 721 113 717',
  email: 'info@scorptec.shop',
}

export const STORE_EMAIL = STORE_CONTACT.email

export const STUDIO_CONTACT: Contact = {
  whatsapp: '254116369266',
  whatsappDisplay: '+254 116 369 266',
  email: 'hamanasi.support@gmail.com',
}

export type EnquiryType = 'web' | 'portfolio' | 'it'

export function contactFor(type: string): Contact {
  return type === 'web' || type === 'portfolio' ? STUDIO_CONTACT : STORE_CONTACT
}

export function waLink(contact: Contact, text: string): string {
  return `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(text)}`
}
