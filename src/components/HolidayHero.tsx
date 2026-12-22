import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Gift, Snowflake, TreePine } from 'lucide-react'
import supabase from '../lib/supabase'
import { DEFAULT_DEALS, normalizePromo, type DealSlide } from '../lib/holidayDeals'

function openDeal(link: string) {
  const href = link.trim()
  if (!href || href === '#marketplace') {
    document.getElementById('marketplace')?.scrollIntoView({ behavior: 'smooth' })
    return
  }
  if (href.startsWith('#')) {
    document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' })
    return
  }
  if (href.startsWith('/')) {
    window.location.assign(href)
    return
  }
  window.open(href, '_blank', 'noopener,noreferrer')
}

function Snowfall() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const flakes = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => {
        const r = (n: number) => {
          const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453
          return x - Math.floor(x)
        }
        return {
          left: r(1) * 100,
          size: 2 + r(2) * 3.5,
          duration: 7 + r(3) * 8,
          delay: -r(4) * 15,
          drift: (r(5) - 0.5) * 90,
          opacity: 0.35 + r(6) * 0.5,
        }
      }),
    []
  )
  if (reduced) return null
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            ['--snow-drift' as string]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  )
}

export default function HolidayHero() {
  const [slides, setSlides] = useState<DealSlide[]>(DEFAULT_DEALS)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const { data } = await supabase.from('site_settings').select('value').eq('key', 'promo_banner').maybeSingle()
        if (!alive) return
        const next = normalizePromo(data?.value)
        if (next) {
          setSlides(next)
          setIndex(0)
        }
      } catch { /* keep built-in deals */ }
    })()
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (slides.length < 2 || paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000)
    return () => window.clearInterval(id)
  }, [slides.length, paused])

  const main = slides[index % slides.length]
  const step = (dir: number) => setIndex((i) => (i + dir + slides.length) % slides.length)

  return (
    <section
      className="relative overflow-hidden bg-[#0B1220]"
      aria-label="Holiday deals"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Snowflake size={30} className="holiday-float pointer-events-none absolute left-3 top-3 z-20 hidden text-white/25 sm:block" aria-hidden="true" />
      <Gift size={26} className="holiday-float-slow pointer-events-none absolute right-4 top-2 z-20 hidden text-white/20 sm:block" aria-hidden="true" />
      <TreePine size={30} className="holiday-float pointer-events-none absolute bottom-3 right-6 z-20 hidden text-white/20 sm:block" aria-hidden="true" />

      <div className="relative mx-auto max-w-[1440px] px-3 py-3 lg:px-6">
        <div
          key={index}
          className="deal-fade relative h-[300px] overflow-hidden rounded-xl bg-[#12161F] sm:h-[380px] lg:h-[440px]"
          role="button"
          tabIndex={0}
          aria-label={main.title || 'Holiday deal'}
          onClick={() => openDeal(main.link)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDeal(main.link) } }}
        >
          {main.image && (
            <img src={main.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220]/90 via-[#0B1220]/35 to-[#0B1220]/5" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1220]/60 via-transparent to-transparent" />

          <Snowfall />

          {/* Headline block — bottom-left, Amazon-style */}
          <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-start gap-2 p-5 sm:p-8 lg:p-10">
            {main.badge && (
              <span className="rounded-full bg-[#F8920E] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#12161F]">{main.badge}</span>
            )}
            <h2 className="max-w-[560px] text-2xl font-black leading-[1.05] text-white sm:text-4xl lg:text-5xl">{main.title}</h2>
            {main.subtitle && (
              <p className="line-clamp-2 max-w-[520px] text-xs text-white/85 sm:text-base">{main.subtitle}</p>
            )}
            <span className="mt-1 inline-flex items-center gap-2 rounded-full bg-[#F8920E] px-5 py-2.5 text-sm font-bold text-[#12161F] shadow-lg transition hover:bg-[#E07F05]">
              Shop now
              <ChevronRight size={16} />
            </span>
            {main.discount && (
              <span className="text-sm font-bold text-[#F8920E]">{main.discount}</span>
            )}
          </div>

          {/* Side arrows */}
          {slides.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous deal"
                onClick={(e) => { e.stopPropagation(); step(-1) }}
                className="absolute left-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#12161F] shadow-md transition hover:bg-white"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Next deal"
                onClick={(e) => { e.stopPropagation(); step(1) }}
                className="absolute right-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#12161F] shadow-md transition hover:bg-white"
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}

          {/* Progress dots — bottom center */}
          {slides.length > 1 && (
            <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5">
              {slides.map((slide, i) => (
                <button
                  key={`${slide.title}-${i}`}
                  type="button"
                  aria-label={`Show deal ${i + 1}`}
                  onClick={(e) => { e.stopPropagation(); setIndex(i) }}
                  className={`h-1.5 rounded-full transition-all ${i === index ? 'w-6 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
