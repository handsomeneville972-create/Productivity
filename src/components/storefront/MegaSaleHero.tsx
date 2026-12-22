import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ArrowRight, BadgePercent, MonitorSmartphone, Gamepad2 } from 'lucide-react'
import { CAMPAIGNS, type Campaign, type CampaignCta } from '../../lib/campaigns'

const AUTOPLAY_MS = 6500

const CAMPAIGN_ICONS = {
  'december-mega-sale': BadgePercent,
  'upgrade-season': MonitorSmartphone,
  'gaming-holiday-deals': Gamepad2,
} as const

function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function CtaLink({
  cta, primary, campaign, onExploreDeals,
}: { cta: CampaignCta; primary: boolean; campaign: Campaign; onExploreDeals?: () => void }) {
  const navigate = useNavigate()
  const base = primary
    ? 'bg-[#f8920e] text-[#12161f] shadow-[0_10px_30px_-10px_rgba(248,146,14,0.7)] hover:bg-[#ffa426]'
    : 'border border-white/25 bg-white/10 text-white backdrop-blur-md hover:border-white/45 hover:bg-white/20'
  const cls = `inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[12px] font-extrabold uppercase tracking-[0.08em] transition duration-200 active:scale-[0.98] sm:px-6 sm:text-[13px] ${base}`

  if (cta.href.startsWith('#')) {
    return (
      <a
        href={cta.href}
        onClick={(e) => {
          e.preventDefault()
          if (cta.href === '#flash-deals' && onExploreDeals) onExploreDeals()
          else scrollToId(cta.href.slice(1))
        }}
        className={cls}
      >
        {cta.label}
        <ArrowRight size={15} />
      </a>
    )
  }
  if (cta.href.startsWith('/')) {
    return (
      <Link
        to={cta.href}
        onClick={(e) => { e.preventDefault(); navigate(cta.href) }}
        className={cls}
        aria-label={`${cta.label} — ${campaign.eyebrow}`}
      >
        {cta.label}
        <ArrowRight size={15} />
      </Link>
    )
  }
  return (
    <a href={cta.href} className={cls}>
      {cta.label}
      <ArrowRight size={15} />
    </a>
  )
}

export default function MegaSaleHero({ onExploreDeals }: { onExploreDeals?: () => void }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [interacted, setInteracted] = useState(false)
  const [reduced, setReduced] = useState(false)
  const touchX = useRef<number | null>(null)
  const count = CAMPAIGNS.length

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (paused || interacted || reduced || count < 2) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS)
    return () => window.clearInterval(id)
  }, [paused, interacted, reduced, count])

  const step = useCallback((dir: number) => {
    setInteracted(true)
    setIndex((i) => (i + dir + count) % count)
  }, [count])

  const goTo = (i: number) => { setInteracted(true); setIndex(i) }

  const particles = useMemo(
    () => Array.from({ length: 14 }, (_, i) => {
      const r = (n: number) => {
        const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453
        return x - Math.floor(x)
      }
      return {
        left: 8 + r(1) * 84,
        top: 20 + r(2) * 70,
        size: 2 + r(3) * 2.5,
        duration: 7 + r(4) * 7,
        delay: -r(5) * 12,
        opacity: 0.25 + r(6) * 0.45,
      }
    }),
    []
  )

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Seasonal promotions"
      className="relative isolate overflow-hidden bg-[#080c15]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return
        const dx = (e.changedTouches[0]?.clientX ?? touchX.current) - touchX.current
        touchX.current = null
        if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1)
      }}
    >
      <h1 className="sr-only">SCORPTEC December Mega Sale 2026 — computers, gaming equipment and essential technology in Kenya</h1>

      <div className="relative h-[560px] sm:h-[540px] lg:h-[600px] xl:h-[640px]">
        {CAMPAIGNS.map((c, i) => {
          const active = i === index
          const CampaignIcon = CAMPAIGN_ICONS[c.id as keyof typeof CAMPAIGN_ICONS] ?? BadgePercent
          return (
            <div
              key={c.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}: ${c.eyebrow}`}
              aria-hidden={!active}
              inert={!active}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${active ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'}`}
            >
              {/* Polished fallback backdrop — visible if the photo is missing or still loading */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_45%,var(--hero-glow),transparent_58%),linear-gradient(115deg,#080c15_0%,#0d1424_55%,#131a2b_100%)]"
                style={{ ['--hero-glow' as string]: c.glow }}
              />
              <picture>
                {c.mobileImage && <source media="(max-width: 767px)" srcSet={c.mobileImage} />}
                <img
                  src={c.image}
                  alt=""
                  width={1392}
                  height={752}
                  loading="eager"
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                  decoding="async"
                  onError={(e) => { e.currentTarget.style.opacity = '0' }}
                  className="absolute inset-0 h-full w-full object-cover object-[68%_42%] sm:object-[70%_45%] lg:object-[72%_center]"
                />
              </picture>

              {/* Readability gradients */}
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-[#070b14]/45 to-transparent lg:bg-gradient-to-r lg:from-[#070b14] lg:via-[#070b14]/72 lg:to-transparent" />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#070b14]/45 via-transparent to-transparent lg:from-transparent" />

              {/* Seasonal decoration (transparent artwork, anchored to the side away from the text) */}
              {c.decoration && (
                <img
                  src={c.decoration}
                  alt=""
                  aria-hidden="true"
                  width={1199}
                  height={1312}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="pointer-events-none absolute -right-4 top-0 z-[11] h-[34%] w-auto select-none object-contain object-top drop-shadow-[0_18px_34px_rgba(0,0,0,0.55)] sm:right-1 sm:h-[42%] lg:bottom-0 lg:top-auto lg:right-0 lg:h-[76%] lg:object-bottom xl:right-6 xl:h-[92%]"
                />
              )}

              {/* Subtle golden particles */}
              {!reduced && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[11] hidden overflow-hidden sm:block">
                  {particles.map((p, pi) => (
                    <span
                      key={pi}
                      className="hero-particle"
                      style={{
                        left: `${p.left}%`,
                        top: `${p.top}%`,
                        width: p.size,
                        height: p.size,
                        opacity: p.opacity,
                        animationDuration: `${p.duration}s`,
                        animationDelay: `${p.delay}s`,
                      }}
                    />
                  ))}
                </div>
              )}

              <div className="absolute inset-0 z-[12] flex items-end pb-16 sm:items-center sm:pb-0">
                <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-14">
                  <div className="max-w-[600px]">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 backdrop-blur-md">
                      <CampaignIcon size={13} style={{ color: c.accent }} aria-hidden="true" />
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/85 sm:text-[11px]">{c.eyebrow}</span>
                    </div>

                    <h2 className="mt-4 text-[34px] font-black leading-[0.94] tracking-[-0.025em] text-white sm:text-[52px] lg:text-[58px] xl:text-[66px]">
                      <span className="block">{c.titleTop}</span>
                      <span
                        className="mt-1 block bg-clip-text text-transparent"
                        style={{ backgroundImage: `linear-gradient(92deg, #ffd68a 0%, ${c.accent} 55%, #ffb347 100%)` }}
                      >
                        {c.titleBottom}
                      </span>
                    </h2>

                    <p className="mt-4 max-w-[460px] text-[13px] leading-relaxed text-white/78 sm:text-[15px]">
                      {c.text}
                    </p>

                    <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:mt-7">
                      <CtaLink cta={c.primary} primary campaign={c} onExploreDeals={onExploreDeals} />
                      <CtaLink cta={c.secondary} primary={false} campaign={c} onExploreDeals={onExploreDeals} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        })}

        {/* Manual arrows */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous promotion"
              className="absolute left-2 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur-md transition hover:border-white/45 hover:bg-black/55 sm:left-4 lg:h-11 lg:w-11"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next promotion"
              className="absolute right-2 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur-md transition hover:border-white/45 hover:bg-black/55 sm:right-4 lg:h-11 lg:w-11"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* Pagination indicators */}
        {count > 1 && (
          <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2" role="tablist" aria-label="Choose promotion">
            {CAMPAIGNS.map((c, i) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show promotion ${i + 1}: ${c.eyebrow}`}
                onClick={() => goTo(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? 'w-8 bg-[#f8920e]' : 'w-2 bg-white/40 hover:bg-white/70'}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
