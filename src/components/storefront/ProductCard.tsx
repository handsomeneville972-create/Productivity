import { Link } from 'react-router-dom'
import { Heart, ShoppingCart, Star, GitCompare, MessageCircle, ClipboardList } from 'lucide-react'
import {
  formatKES, productHref, discountPercent, specChips, isOutOfStock, type StoreProduct,
} from '../../lib/storefront'

type ProductCardProps = {
  p: StoreProduct
  view?: 'grid' | 'list' | string
  priority?: boolean
  wishlist?: number[]
  compare?: number[]
  quoteItems?: number[]
  onWish?: (id: number) => void
  onCompare?: (id: number) => void
  onQuote?: (id: number) => void
  onAdd: (p: StoreProduct) => void
  onWhats?: (p: StoreProduct) => void
  onView?: (p: StoreProduct) => void
}

const FALLBACK_IMAGE = '/img/ultrabook.jpg'

function stockLabel(p: StoreProduct): { text: string; tone: string } {
  if (isOutOfStock(p)) return { text: 'Out of stock', tone: 'text-red-600' }
  if (p.stock <= 5) return { text: `Only ${p.stock} left`, tone: 'text-amber-700' }
  return { text: 'In stock', tone: 'text-emerald-700' }
}

function priceNode(p: StoreProduct) {
  const variants = Array.isArray(p.variants) ? p.variants : []
  if (variants.length > 1) {
    const min = Math.min(...variants.map((v) => Number(v.price) || 0))
    return <span>From {formatKES(min)}</span>
  }
  return <span>{formatKES(p.price)}</span>
}

export default function ProductCard({
  p, view = 'grid', priority, wishlist = [], compare = [], quoteItems = [],
  onWish, onCompare, onQuote, onAdd, onWhats, onView,
}: ProductCardProps) {
  const href = productHref(p)
  const discount = discountPercent(p)
  const saved = wishlist.includes(p.id)
  const variants = Array.isArray(p.variants) ? p.variants : []
  const hasVariants = variants.length > 0
  const soldOut = isOutOfStock(p)
  const stock = stockLabel(p)
  const chips = specChips(p)
  const condition = p.condition === 'New' ? 'Brand New' : p.condition === 'Ex-Display' ? 'Ex-UK' : p.condition
  const imgFallback = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const el = e.currentTarget
    if (!el.src.endsWith(FALLBACK_IMAGE)) el.src = FALLBACK_IMAGE
  }
  const ctaLabel = soldOut ? 'Out of stock' : hasVariants ? 'Choose options' : 'Add to bag'

  const handleCta = () => {
    if (soldOut) return
    if (hasVariants && onView) onView(p)
    else onAdd(p)
  }

  if (view === 'list') {
    return (
      <article className="flex gap-3 rounded-2xl border border-[#E4DED2] bg-white p-3.5 transition hover:border-[#cfc7ba] hover:shadow-sm">
        <Link to={href} className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E4DED2] bg-[#faf8f4] p-1.5 lg:h-28 lg:w-28">
          <img src={p.image || FALLBACK_IMAGE} alt={p.name} loading="lazy" decoding="async" sizes="112px" onError={imgFallback} className="h-full w-full object-contain" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8a8275]">{p.brand} • {condition}</div>
              <Link to={href} className="mt-0.5 line-clamp-2 block text-left text-[15px] font-semibold leading-tight text-[#12161f] hover:text-[#c76a03]">{p.name}</Link>
            </div>
            <button
              type="button"
              onClick={() => onWish?.(p.id)}
              aria-label={saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
              aria-pressed={saved}
              className={`grid shrink-0 place-items-center rounded-full border p-1.5 transition ${saved ? 'border-[#12161f] bg-[#12161f] text-white' : 'border-[#E4DED2] bg-white text-[#6f685c] hover:border-[#c9c0b2] hover:text-[#12161f]'}`}
            >
              <Heart size={13} className={saved ? 'fill-white' : ''} />
            </button>
          </div>
          {chips.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {chips.map((c) => <span key={c} className="rounded-md bg-[#f4f0e8] px-1.5 py-0.5 text-[10px] text-[#5a6068]">{c}</span>)}
            </div>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            {p.rating > 0 && <span className="inline-flex items-center gap-1 text-[#5a6068]"><Star size={10} className="fill-[#f8920e] text-[#f8920e]" />{p.rating.toFixed(1)}</span>}
            <span className={`font-medium ${stock.tone}`}>{stock.text}</span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-[17px] font-extrabold text-[#12161f]">{priceNode(p)}</span>
                {discount > 0 && <span className="rounded-md bg-[#e03a2f] px-1.5 py-0.5 text-[10px] font-bold text-white">-{discount}%</span>}
              </div>
              {discount > 0 && p.original_price && <div className="text-[11px] text-[#8a8275] line-through">{formatKES(p.original_price)}</div>}
            </div>
            <div className="flex items-center gap-1.5">
              {onCompare && (
                <button type="button" onClick={() => onCompare(p.id)} aria-label={`Compare ${p.name}`} className={`grid h-8 w-8 place-items-center rounded-full border transition ${compare.includes(p.id) ? 'border-[#12161f] bg-[#12161f] text-white' : 'border-[#E4DED2] bg-white text-[#6f685c] hover:text-[#12161f]'}`}>
                  <GitCompare size={13} />
                </button>
              )}
              {onQuote && (
                <button type="button" onClick={() => onQuote(p.id)} aria-label={`Add ${p.name} to quotation`} className={`grid h-8 w-8 place-items-center rounded-full border transition ${quoteItems.includes(p.id) ? 'border-[#12161f] bg-[#12161f] text-white' : 'border-[#E4DED2] bg-white text-[#6f685c] hover:text-[#12161f]'}`}>
                  <ClipboardList size={13} />
                </button>
              )}
              {onWhats && (
                <button type="button" onClick={() => onWhats(p)} aria-label={`Ask about ${p.name} on WhatsApp`} className="grid h-8 w-8 place-items-center rounded-full border border-[#E4DED2] bg-white text-[#1c2536] transition hover:bg-[#f4f0e8]">
                  <MessageCircle size={13} />
                </button>
              )}
              <button type="button" onClick={handleCta} disabled={soldOut} className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${soldOut ? 'cursor-not-allowed bg-[#E4DED2] text-[#12161f]/60' : 'bg-[#f8920e] text-[#12161f] hover:bg-[#e07f05]'}`}>
                {hasVariants ? 'Choose' : soldOut ? 'Out of stock' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      </article>
    )
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E4DED2] bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#d3cabd] hover:shadow-[0_14px_34px_-22px_rgba(18,22,31,0.55)]">
      <Link to={href} className="relative block aspect-square overflow-hidden bg-[#faf8f4] p-3" aria-label={p.name}>
        <img
          src={p.image || FALLBACK_IMAGE}
          alt={p.name}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 220px"
          onError={imgFallback}
          className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-2 top-2 z-10 flex flex-col items-start gap-1">
          {discount > 0 && <span className="rounded-lg bg-[#e03a2f] px-2 py-0.5 text-[11px] font-extrabold text-white shadow-sm">-{discount}%</span>}
          {p.is_featured && discount === 0 && <span className="rounded-lg bg-[#12161f] px-2 py-0.5 text-[10px] font-semibold text-white">Featured</span>}
        </div>
        <button
          type="button"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onWish?.(p.id) }}
          aria-label={saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
          aria-pressed={saved}
          className={`absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full border bg-white/95 shadow-sm backdrop-blur transition ${saved ? 'border-[#12161f] bg-[#12161f] text-white' : 'border-[#E4DED2] text-[#6f685c] hover:border-[#c9c0b2] hover:text-[#12161f]'}`}
        >
          <Heart size={14} className={saved ? 'fill-white' : ''} />
        </button>
      </Link>

      <div className="flex flex-1 flex-col border-t border-[#E4DED2]/70 p-3">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8a8275]">
          <span className="truncate">{p.brand}</span>
          <span className="text-[#d3cabd]">•</span>
          <span className="truncate">{condition}</span>
        </div>
        <Link to={href} className="mt-1 line-clamp-2 min-h-[2.5em] text-[13px] font-semibold leading-snug text-[#12161f] transition group-hover:text-[#c76a03]">
          {p.name}
        </Link>
        {chips.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {chips.map((c) => (
              <span key={c} className="max-w-full truncate rounded-md bg-[#f4f0e8] px-1.5 py-0.5 text-[10px] leading-tight text-[#5a6068]">{c}</span>
            ))}
          </div>
        )}
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
          {p.rating > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[#5a6068]">
              <Star size={10} className="fill-[#f8920e] text-[#f8920e]" />
              <span className="font-semibold text-[#12161f]">{p.rating.toFixed(1)}</span>
            </span>
          )}
          <span className={`${p.rating > 0 ? 'ml-auto' : ''} inline-flex items-center gap-1 font-medium ${stock.tone}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${isOutOfStock(p) ? 'bg-red-500' : p.stock <= 5 ? 'bg-amber-500' : 'bg-emerald-500'}`} />
            {stock.text}
          </span>
        </div>

        <div className="mt-auto pt-2.5">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="text-[17px] font-extrabold leading-none tracking-[-0.01em] text-[#12161f]">{priceNode(p)}</span>
            {discount > 0 && p.original_price && (
              <span className="text-[11px] text-[#8a8275] line-through">{formatKES(p.original_price)}</span>
            )}
          </div>
          <button
            type="button"
            onClick={handleCta}
            disabled={soldOut}
            aria-label={soldOut ? `${p.name} is out of stock` : `${ctaLabel}: ${p.name}`}
            className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition ${soldOut ? 'cursor-not-allowed bg-[#ece7dd] text-[#8a8275]' : 'bg-[#f8920e] text-[#12161f] hover:bg-[#e07f05] active:scale-[0.98]'}`}
          >
            <ShoppingCart size={13} />
            {ctaLabel}
          </button>
        </div>
      </div>
    </article>
  )
}
