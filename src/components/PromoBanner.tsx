import { useEffect, useState } from 'react'
import { X, Sparkles, ArrowRight } from 'lucide-react'
import supabase from '../lib/supabase'

type Promo = {
  title?: string
  subtitle?: string
  badge?: string
  link?: string
  image?: string
  active?: boolean
  endDate?: string
}

const DISMISS_KEY = 'scorptec:promo-banner-dismissed'

export default function PromoBanner() {
  const [promo, setPromo] = useState<Promo | null>(null)
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem(DISMISS_KEY) === '1' } catch { return false }
  })

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const { data } = await supabase.from('site_settings').select('key,value').eq('key', 'promo_banner').maybeSingle()
        if (!alive) return
        const v = data?.value
        if (v && typeof v === 'object') setPromo(v as Promo)
      } catch { /* keep empty */ }
    })()
    return () => { alive = false }
  }, [])

  const active = !!promo?.active
  const expired = promo?.endDate ? new Date(promo.endDate).getTime() < Date.now() : false
  if (!active || expired || dismissed) return null
  if (!promo?.title && !promo?.subtitle) return null

  const dismiss = () => {
    setDismissed(true)
    try { sessionStorage.setItem(DISMISS_KEY, '1') } catch { /* ignore */ }
  }

  const content = (
    <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
      {promo.image && (
        <img src={promo.image} alt="" className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl object-cover border border-white/20 shrink-0" />
      )}
      <div className="flex-1 min-w-0 text-center sm:text-left">
        {promo.badge && (
          <span className="inline-block mb-1 text-[10px] font-black tracking-widest bg-white/20 text-white px-2 py-0.5 rounded-full">
            {promo.badge}
          </span>
        )}
        <div className="text-sm sm:text-base font-black leading-tight text-white">{promo.title}</div>
        {promo.subtitle && <div className="text-xs text-white/80 mt-0.5 line-clamp-2">{promo.subtitle}</div>}
      </div>
      {promo.link && (
        <a
          href={promo.link}
          className="inline-flex items-center gap-1.5 shrink-0 rounded-full bg-white text-[#12161F] px-4 py-2 text-xs font-bold hover:bg-[#F4F0E8] transition"
        >
          Shop now <ArrowRight size={13} />
        </a>
      )}
    </div>
  )

  return (
    <div className="fixed inset-x-3 bottom-3 z-[60] sm:left-auto sm:right-5 sm:bottom-5 sm:w-[420px]">
      <div className="relative rounded-2xl bg-gradient-to-r from-[#1C2536] to-[#0B1220] p-3.5 pr-10 text-white shadow-2xl shadow-black/30 border border-white/10">
        {content}
        <button
          onClick={dismiss}
          aria-label="Dismiss promotion"
          className="absolute top-2 right-2 grid h-7 w-7 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white transition"
        >
          <X size={15} />
        </button>
        <Sparkles size={14} className="absolute -top-2 -left-2 text-[#F8920E]" />
      </div>
    </div>
  )
}