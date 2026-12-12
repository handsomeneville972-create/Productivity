import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import supabase from './supabase'

/**
 * Store settings that the admin edits in Store Settings.
 *
 * The values live in the `site_settings` table (key + JSON value). This file
 * is the one place that reads them into a plain object, so the shop pages,
 * checkout and product pages all show the same email, phone, address and
 * delivery fees. If the load fails, the defaults below are used, which match
 * the values stored in the database today.
 */

export type StoreSettings = {
  name: string
  currencyCode: string
  currencySymbol: string
  email: string
  whatsapp: string        // digits only, for wa.me and tel: links
  whatsappDisplay: string // readable form, e.g. +254 721 113 717
  address: string         // full address text
  addressShort: string    // address without the trailing country
  siteUrl: string
  logoUrl: string         // empty means use the built-in logo file
  fees: Record<string, number>
}

export const DEFAULT_FEES: Record<string, number> = {
  Nairobi: 1500,
  Mombasa: 2200,
  Kisumu: 1800,
  Nakuru: 1700,
  Eldoret: 2000,
  Default: 2000,
}

export function formatWhatsApp(digits: string): string {
  const d = String(digits || '').replace(/\D/g, '')
  if (d.startsWith('254') && d.length === 12) return `+254 ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}`
  if (d.startsWith('0') && d.length === 10) return `0${d.slice(1, 4)} ${d.slice(4, 7)} ${d.slice(7)}`
  return d ? `+${d}` : ''
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  name: 'SCORPTEC',
  currencyCode: 'KES',
  currencySymbol: 'KSh',
  email: 'info@scorptec.shop',
  whatsapp: '254721113717',
  whatsappDisplay: formatWhatsApp('254721113717'),
  address: 'Westlands, Nairobi, Kenya',
  addressShort: 'Westlands, Nairobi',
  siteUrl: 'https://www.scorptec.shop',
  logoUrl: '',
  fees: { ...DEFAULT_FEES },
}

function asObject(value: any): Record<string, any> {
  if (!value) return {}
  if (typeof value === 'string') {
    try { const parsed = JSON.parse(value); return parsed && typeof parsed === 'object' ? parsed : {} }
    catch { return { text: value } }
  }
  return typeof value === 'object' ? value : {}
}

/** Turn site_settings rows (key + JSON value) into typed settings. */
export function settingsFromRows(rows: { key: string; value: any }[]): StoreSettings {
  const byKey = new Map<string, Record<string, any>>()
  for (const row of rows || []) byKey.set(row.key, asObject(row.value))
  const pick = (key: string) => byKey.get(key) || {}
  const d = DEFAULT_STORE_SETTINGS

  const waObj = pick('whatsapp_number')
  const whatsapp = String(waObj.number || waObj.whatsapp || waObj.phone || d.whatsapp).replace(/\D/g, '') || d.whatsapp

  const address = String(pick('address').text || pick('address').address || d.address)

  const fees: Record<string, number> = { ...DEFAULT_FEES }
  const feeObj = pick('delivery_fee')
  for (const city of Object.keys(DEFAULT_FEES)) {
    const raw = feeObj[city] ?? feeObj[city.toLowerCase()]
    const n = Number(raw)
    if (raw !== undefined && Number.isFinite(n) && n >= 0) fees[city] = Math.round(n)
  }

  const currency = pick('currency')
  const logo = pick('logo_url')

  return {
    name: String(pick('store_name').text || pick('store_name').name || d.name),
    currencyCode: String(currency.code || d.currencyCode),
    currencySymbol: String(currency.symbol || d.currencySymbol),
    email: String(pick('support_email').email || d.email),
    whatsapp,
    whatsappDisplay: String(waObj.display || waObj.whatsappDisplay || formatWhatsApp(whatsapp)),
    address,
    addressShort: address.replace(/,?\s*Kenya$/i, '').trim() || address,
    siteUrl: String(pick('site_url').url || pick('site_url').site_url || d.siteUrl).replace(/\/+$/, ''),
    logoUrl: String(logo.url || logo.logo_url || logo.logo || ''),
    fees,
  }
}

const StoreSettingsContext = createContext<StoreSettings>(DEFAULT_STORE_SETTINGS)

export function StoreSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS)
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { data } = await supabase.from('site_settings').select('key,value')
        if (!cancelled && data && data.length) setSettings(settingsFromRows(data as any))
      } catch { /* keep defaults */ }
    })()
    return () => { cancelled = true }
  }, [])
  const value = useMemo(() => settings, [settings])
  return <StoreSettingsContext.Provider value={value}>{children}</StoreSettingsContext.Provider>
}

export function useStoreSettings(): StoreSettings {
  return useContext(StoreSettingsContext)
}
