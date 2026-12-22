import { useEffect, useMemo, useRef, useState } from 'react'
import { Zap, Clock, ArrowRight, ChevronLeft, ChevronRight, Tag } from 'lucide-react'
import supabase from '../../lib/supabase'
import { DECEMBER_CAMPAIGN_END } from '../../lib/campaigns'
import { discountPercent, isOutOfStock, type StoreProduct } from '../../lib/storefront'
import ProductCard from './ProductCard'

type FlashDealsProps = {
  products: StoreProduct[]
  wishlist: number[]
  onWish: (id: number) => void
  onAdd: (p: StoreProduct) => void
  onView: (p: StoreProduct) => void
  onViewAllDeals: () => void
}

function useCountdown(endAt: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const remaining = Math.max(0, endAt - now)
  const totalSeconds = Math.floor(remaining / 1000)
  return {
    remaining,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  }
}

function pad(n: number) { return String(n).padStart(2, '0') }

export default function FlashDeals({
  products, wishlist, onWish, onAdd, onView, onViewAllDeals,
}: FlashDealsProps) {
  // Campaign end date: admin promo_banner endDate when set, else the December Mega Sale date.
  const [endAt, setEndAt] = useState(() => new Date(DECEMBER_CAMPAIGN_END).getTime())
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const { data } = await supabase.from('site_settings').select('value').eq('key', 'promo_banner').maybeSingle()
        if (!alive || !data?.value) return
        const v = data.value as Record<string, unknown>
        const candidates = [
          v.endDate,
          ...(Array.isArray(v.slides) ? (v.slides as Record<string, unknown>[]).map((s) => s?.endDate) : []),
        ]
        const future = candidates
          .map((x) => (typeof x === 'string' ? new Date(x).getTime() : NaN))
          .filter((t) => Number.isFinite(t) && t > Date.now())
        if (future.length) setEndAt(Math.min(...future))
      } catch { /* keep the December campaign end date */ }
    })()
    return () => { alive = false }
  }, [])

  const countdown = useCountdown(endAt)
  const campaignActive = countdown.remaining > 0

  const deals = useMemo(() => {
    const discounted = products
      .filter((p) => discountPercent(p) > 0)
      .sort((a, b) => discountPercent(b) - discountPercent(a) || (b.original_price! - b.price) - (a.original_price! - a.price))
    // Keep the most useful selection: available first, then out of stock.
    return [...discounted.filter((p) => !isOutOfStock(p)), ...discounted.filter((p) => isOutOfStock(p))].slice(0, 12)
  }, [products])

  const fallbackFeatured = useMemo(
    () => products.filter((p) => p.is_featured && !isOutOfStock(p)).slice(0, 12),
    [products]
  )

  const showingDeals = deals.length > 0
  const items = showingDeals ? deals : fallbackFeatured
  if (items.length === 0) return null

  const isFlash = showingDeals && campaignActive
  const title = isFlash ? 'Flash Deals' : showingDeals ? 'Featured Deals' : 'Featured Deals'
  const subtitle = isFlash
    ? 'Limited-time promotional prices on selected products. The countdown matches the current campaign end date.'
    : showingDeals
      ? 'Selected products with genuine reductions from their previous listed price.'
      : 'Popular products from the Scorptec catalogue, ready to order.'

  const scroll = (dir: number) => {
    const el = scroller.current
    if (!el) return
    el.scrollBy({ left: dir * Math.max(320, el.clientWidth * 0.78), behavior: 'smooth' })
  }

  return (
    <section id="flash-deals" aria-labelledby="flash-deals-heading" className="border-y border-[#f3e1c4] bg-[linear-gradient(180deg,#fff8ee_0%,#fffdf9_100%)]">
      <div className="mx-auto max-w-[1440px] px-4 py-7 lg:px-6 lg:py-9">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#e03a2f] text-white">
                {isFlash ? <Zap size={15} /> : <Tag size={14} />}
              </span>
              <span className="label-mono text-[#c0392b]">{isFlash ? 'Limited-time event' : 'Featured offers'}</span>
            </div>
            <h2 id="flash-deals-heading" className="mt-1.5 text-[24px] font-black tracking-[-0.02em] text-[#12161f] sm:text-[30px]">
              {title}
            </h2>
            <p className="mt-1 max-w-[620px] text-[13px] leading-relaxed text-[#7a7468] sm:text-sm">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isFlash && (
              <div className="flex items-center gap-2" role="timer" aria-label={`Flash sale ends in ${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes`}>
                <span className="hidden items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7a7468] sm:inline-flex">
                  <Clock size={13} /> Ends in
                </span>
                {[
                  { v: countdown.days, l: 'days' },
                  { v: countdown.hours, l: 'hrs' },
                  { v: countdown.minutes, l: 'min' },
                  { v: countdown.seconds, l: 'sec' },
                ].map((u, i) => (
                  <span key={u.l} className="flex items-center gap-1">
                    {i > 0 && <span className="text-[15px] font-black text-[#b9ad9c]">:</span>}
                    <span className="flex flex-col items-center rounded-lg bg-[#12161f] px-2 py-1 text-white shadow-sm">
                      <span className="price text-[15px] font-extrabold leading-none sm:text-base">{pad(u.v)}</span>
                      <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-wider text-white/65">{u.l}</span>
                    </span>
                  </span>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={onViewAllDeals}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#12161f] px-4 py-2 text-[12px] font-bold text-white transition hover:bg-[#1c2536]"
            >
              {showingDeals ? 'View all deals' : 'View all products'} <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="relative">
          <div ref={scroller} className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {items.map((p, i) => (
              <div key={p.id} className="w-[164px] shrink-0 snap-start sm:w-[196px] lg:w-[212px]">
                <ProductCard
                  p={p}
                  priority={i < 3}
                  wishlist={wishlist}
                  onWish={onWish}
                  onAdd={onAdd}
                  onView={onView}
                />
              </div>
            ))}
          </div>
          {items.length > 2 && (
            <>
              <button
                type="button"
                onClick={() => scroll(-1)}
                aria-label="Scroll flash deals left"
                className="absolute -left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[#E4DED2] bg-white text-[#12161f] shadow-[0_10px_24px_-12px_rgba(18,22,31,0.45)] transition hover:border-[#12161f] sm:grid"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => scroll(1)}
                aria-label="Scroll flash deals right"
                className="absolute -right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[#E4DED2] bg-white text-[#12161f] shadow-[0_10px_24px_-12px_rgba(18,22,31,0.45)] transition hover:border-[#12161f] sm:grid"
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
