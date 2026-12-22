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

function DealFace({ slide, tall }: { slide: DealSlide; tall?: boolean }) {
  return (
    <div className={`relative overflow-hidden rounded-xl bg-[#12161F] text-left ${tall ? 'h-[168px] sm:h-[220px] lg:h-[280px]' : 'h-[120px] lg:h-[136px]'}`}>
      {slide.image && (
        <img src={slide.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0B1220]/82 via-[#0B1220]/40 to-[#0B1220]/10" />
      <div className="relative flex h-full max-w-[480px] flex-col justify-end p-4 sm:p-5">
        {slide.badge && (
          <span className="mb-1.5 w-fit rounded-full bg-[#F8920E] px-2.5 py-0.5 text-[11px] font-bold text-[#12161F]">{slide.badge}</span>
        )}
        <div className={`font-black leading-tight text-white ${tall ? 'text-xl sm:text-3xl' : 'text-base'}`}>{slide.title}</div>
        {slide.discount && <div className="mt-1 text-sm font-bold text-[#F8920E]">{slide.discount}</div>}
        {tall && slide.subtitle && <p className="mt-1 line-clamp-2 text-xs text-white/80 sm:text-sm">{slide.subtitle}</p>}
      </div>
    </div>
  )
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
      Array.from({ length: 26 }, (_, i) => {
        const r = (n: number) => {
          const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453
          return x - Math.floor(x)
        }
        return {
          left: r(1) * 100,
          size: 2 + r(2) * 3,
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
    if (slides.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 5000)
    return () => window.clearInterval(id)
  }, [slides.length])

  const main = slides[index % slides.length]
  const sideA = slides.length > 1 ? slides[(index + 1) % slides.length] : null
  const sideB = slides.length > 2 ? slides[(index + 2) % slides.length] : null

  const step = (dir: number) => setIndex((i) => (i + dir + slides.length) % slides.length)

  return (
    <section className="relative overflow-hidden bg-[#F7F5F1]" aria-label="Holiday deals">
      <Snowflake size={30} className="holiday-float pointer-events-none absolute -left-2 top-2 hidden text-[#F8920E]/50 sm:block" aria-hidden="true" />
      <Gift size={26} className="holiday-float-slow pointer-events-none absolute right-3 top-1 hidden text-[#1C2536]/40 sm:block" aria-hidden="true" />
      <TreePine size={30} className="holiday-float pointer-events-none absolute -right-2 bottom-1 hidden text-[#1C2536]/40 sm:block" aria-hidden="true" />
      <div className="relative mx-auto max-w-[1440px] px-3 py-3 lg:px-6">
        <div className={`relative grid gap-2 ${sideA ? 'lg:grid-cols-[1.7fr_0.75fr]' : ''}`}>
          <Snowfall />
          <div className="relative">
            <button type="button" onClick={() => openDeal(main.link)} className="block w-full text-left" aria-label={main.title || 'Holiday deal'}>
              <DealFace slide={main} tall />
            </button>
            {slides.length > 1 && (
              <>
                <button type="button" aria-label="Previous deal" onClick={() => step(-1)} className="absolute left-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#12161F] shadow-sm hover:bg-white">
                  <ChevronLeft size={16} />
                </button>
                <button type="button" aria-label="Next deal" onClick={() => step(1)} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#12161F] shadow-sm hover:bg-white">
                  <ChevronRight size={16} />
                </button>
              </>
            )}
          </div>
          {sideA && (
            <div className="hidden gap-2 lg:grid">
              <button type="button" onClick={() => openDeal(sideA.link)} className="block w-full text-left" aria-label={sideA.title || 'Deal'}>
                <DealFace slide={sideA} />
              </button>
              {sideB && (
                <button type="button" onClick={() => openDeal(sideB.link)} className="block w-full text-left" aria-label={sideB.title || 'Deal'}>
                  <DealFace slide={sideB} />
                </button>
              )}
            </div>
          )}
        </div>
        {slides.length > 1 && (
          <div className="mt-2 flex items-center justify-center gap-1.5">
            {slides.map((slide, i) => (
              <button
                key={`${slide.title}-${i}`}
                type="button"
                aria-label={`Show deal ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition ${i === index ? 'w-5 bg-[#F8920E]' : 'w-1.5 bg-[#12161F]/25'}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
