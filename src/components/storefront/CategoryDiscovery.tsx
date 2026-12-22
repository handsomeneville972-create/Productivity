import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { TAXONOMY } from '../../data/taxonomy'
import { productInGroup, NAV_LABELS, type StoreProduct } from '../../lib/storefront'

const FALLBACK_IMAGES: Record<string, string> = {
  'computers-systems': '/img/gaming-laptop.jpg',
  'pc-components-parts': '/img/gpu.jpg',
  'storage-devices': '/img/ssd.jpg',
  'monitors-peripherals': '/img/monitor-27.jpg',
  'cables-accessories': '/img/keyboard.jpg',
  networking: '/img/router.jpg',
  'printers-office': '/img/hero-workspace.jpg',
  'software-mobile': '/img/headset.jpg',
  // taxonomy slugs in the database
  'pc-components': '/img/gpu.jpg',
  'printers-office-equipment': '/img/hero-workspace.jpg',
}

export default function CategoryDiscovery({
  products, groupCounts,
}: { products: StoreProduct[]; groupCounts: Record<string, number> }) {
  const tiles = useMemo(() => {
    return TAXONOMY
      .filter((g) => (groupCounts[g.name] || 0) > 0)
      .map((g) => {
        const inGroup = products.filter((p) => productInGroup(p, g.name) && p.image)
        const rep = inGroup.find((p) => p.is_featured) || inGroup[0]
        const subNames = g.subs.filter((s) => products.some((p) => (p.subcategories || []).includes(s.name))).map((s) => s.name)
        return {
          group: g,
          label: NAV_LABELS[g.name] || g.name,
          name: g.name,
          count: groupCounts[g.name] || 0,
          image: rep?.image || FALLBACK_IMAGES[g.slug] || '/img/hero-components.jpg',
          subNames,
        }
      })
  }, [products, groupCounts])

  if (tiles.length === 0) return null

  return (
    <section id="categories" aria-labelledby="categories-heading" className="bg-white">
      <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 lg:py-10">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <div className="label-mono text-[#c76a03]">Shop by category</div>
            <h2 id="categories-heading" className="mt-1.5 text-[22px] font-black tracking-[-0.02em] text-[#12161f] sm:text-[28px]">
              Find the right technology
            </h2>
            <p className="mt-1 text-[13px] text-[#7a7468] sm:text-sm">Browse the categories stocked in our catalogue today.</p>
          </div>
          <Link to="/shop" className="hidden shrink-0 items-center gap-1.5 text-[13px] font-bold text-[#12161f] transition hover:text-[#c76a03] sm:inline-flex">
            View all products <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-4 gap-2.5 sm:gap-3 lg:grid-cols-8">
          {tiles.map((t) => (
            <Link
              key={t.group.slug}
              to={`/shop/${t.group.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4DED2] bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#f8920e] hover:shadow-[0_14px_30px_-20px_rgba(18,22,31,0.5)]"
              aria-label={`${t.label}, ${t.count} products`}
            >
              <div className="relative aspect-square overflow-hidden bg-[#f4f0e8]">
                <img
                  src={t.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 640px) 25vw, 14vw"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  onError={(e) => { e.currentTarget.src = FALLBACK_IMAGES[t.group.slug] || '/img/hero-components.jpg' }}
                />
                <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-sm">
                  {t.count}
                </span>
              </div>
              <div className="px-2 pb-2.5 pt-2 lg:px-2.5">
                <div className="line-clamp-2 text-[11px] font-bold leading-tight text-[#12161f] sm:text-[12.5px]">{t.label}</div>
                <div className="mt-0.5 hidden truncate text-[10.5px] text-[#8a8275] sm:block">
                  {t.subNames[0] || `${t.count} products`}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
