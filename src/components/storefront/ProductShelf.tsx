import { useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import ProductCard from './ProductCard'
import type { StoreProduct } from '../../lib/storefront'

type ShelfProps = {
  id?: string
  eyebrow?: string
  title: string
  subtitle?: string
  products: StoreProduct[]
  wishlist: number[]
  onWish: (id: number) => void
  onAdd: (p: StoreProduct) => void
  onView: (p: StoreProduct) => void
  onCompare?: (id: number) => void
  onQuote?: (id: number) => void
  onWhats?: (p: StoreProduct) => void
  compare?: number[]
  quoteItems?: number[]
  viewAllLabel?: string
  onViewAll?: () => void
  viewAllTo?: string
  priority?: boolean
  headerExtra?: ReactNode
  tone?: 'white' | 'soft'
}

export function SectionHeading({
  eyebrow, title, subtitle, id, viewAllLabel, onViewAll, viewAllTo, extra,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  id?: string
  viewAllLabel?: string
  onViewAll?: () => void
  viewAllTo?: string
  extra?: ReactNode
}) {
  const linkCls = 'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E4DED2] bg-white px-4 py-2 text-[12px] font-bold text-[#12161f] transition hover:border-[#12161f] hover:bg-[#12161f] hover:text-white'
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <div className="label-mono text-[#c76a03]">{eyebrow}</div>}
        <h2 id={id} className="mt-1 text-[22px] font-black tracking-[-0.02em] text-[#12161f] sm:text-[28px]">{title}</h2>
        {subtitle && <p className="mt-1 max-w-[620px] text-[13px] leading-relaxed text-[#7a7468] sm:text-sm">{subtitle}</p>}
      </div>
      {extra}
      {viewAllTo && !extra && (
        <Link to={viewAllTo} className={linkCls}>{viewAllLabel || 'View all'} <ArrowRight size={14} /></Link>
      )}
      {onViewAll && !extra && (
        <button type="button" onClick={onViewAll} className={linkCls}>{viewAllLabel || 'View all'} <ArrowRight size={14} /></button>
      )}
    </div>
  )
}

export default function ProductShelf({
  id, eyebrow, title, subtitle, products, wishlist, onWish, onAdd, onView,
  onCompare, onQuote, onWhats, compare = [], quoteItems = [],
  viewAllLabel, onViewAll, viewAllTo, priority, headerExtra, tone = 'white',
}: ShelfProps) {
  const scroller = useRef<HTMLDivElement>(null)

  if (!products.length) return null

  const scroll = (dir: number) => {
    const el = scroller.current
    if (!el) return
    el.scrollBy({ left: dir * Math.max(320, el.clientWidth * 0.78), behavior: 'smooth' })
  }

  return (
    <section id={id} aria-labelledby={id ? `${id}-heading` : undefined} className={tone === 'soft' ? 'bg-[#f7f5f1]' : 'bg-white'}>
      <div className="mx-auto max-w-[1440px] px-4 py-7 lg:px-6 lg:py-9">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          subtitle={subtitle}
          id={id ? `${id}-heading` : undefined}
          viewAllLabel={viewAllLabel}
          onViewAll={onViewAll}
          viewAllTo={viewAllTo}
          extra={headerExtra}
        />
        <div className="relative">
          <div
            ref={scroller}
            className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
          >
            {products.map((p, i) => (
              <div key={p.id} className="w-[164px] shrink-0 snap-start sm:w-[196px] lg:w-[212px]">
                <ProductCard
                  p={p}
                  priority={priority && i < 4}
                  wishlist={wishlist}
                  compare={compare}
                  quoteItems={quoteItems}
                  onWish={onWish}
                  onCompare={onCompare}
                  onQuote={onQuote}
                  onAdd={onAdd}
                  onWhats={onWhats}
                  onView={onView}
                />
              </div>
            ))}
          </div>
          {products.length > 2 && (
            <>
              <button
                type="button"
                onClick={() => scroll(-1)}
                aria-label={`Scroll ${title} left`}
                className="absolute -left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[#E4DED2] bg-white text-[#12161f] shadow-[0_10px_24px_-12px_rgba(18,22,31,0.45)] transition hover:border-[#12161f] sm:grid"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => scroll(1)}
                aria-label={`Scroll ${title} right`}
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
