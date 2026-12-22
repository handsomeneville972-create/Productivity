import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, ShoppingCart, Heart, Menu, X, User, ChevronDown, GitCompare,
  Package, FileText, ShieldCheck, Phone, Tag, ArrowRight,
} from 'lucide-react'
import { TAXONOMY, type CategoryGroup } from '../../data/taxonomy'
import { formatKES, NAV_LABELS, SHORT_LABELS } from '../../lib/storefront'
import type { StoreProduct } from '../../lib/storefront'
import type { StoreSettings } from '../../lib/storeSettings'

type HeaderProps = {
  store: StoreSettings
  products: StoreProduct[]
  groupCounts: Record<string, number>
  search: string
  onSearchChange: (v: string) => void
  onSearchSubmit: (query: string, group: string) => void
  onSelectSuggestion: (p: StoreProduct) => void
  cartCount: number
  wishlistCount: number
  compareCount: number
  onOpenCart: () => void
  onOpenWishlist: () => void
  onOpenCompare: () => void
  onOpenTracking: () => void
  onOpenQuote: () => void
  onOpenDeals: () => void
}

function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function SearchBox({
  products, search, onSearchChange, onSearchSubmit, onSelectSuggestion, onGroupSearch, compact,
}: {
  products: StoreProduct[]
  search: string
  onSearchChange: (v: string) => void
  onSearchSubmit: (query: string, group: string) => void
  onSelectSuggestion: (p: StoreProduct) => void
  onGroupSearch: (group: string) => void
  compact?: boolean
}) {
  const [scope, setScope] = useState('All')
  const [open, setOpen] = useState(false)
  const [idx, setIdx] = useState(-1)
  const q = search.trim().toLowerCase()

  const pool = useMemo(() => {
    if (scope !== 'All') {
      return products.filter((p) => {
        const subs = p.subcategories?.length ? p.subcategories : []
        return p.category === scope || subs.some((s) => TAXONOMY.find((g) => g.name === scope)?.subs.some((x) => x.name === s))
      })
    }
    return products
  }, [products, scope])

  const suggestions = useMemo(() => {
    if (q.length >= 2) {
      return pool.filter((p) =>
        p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) || p.category.toLowerCase().includes(q) ||
        (p.subcategories || []).some((s) => s.toLowerCase().includes(q)) ||
        [p.processor, p.ram, p.storage, p.graphics].some((f) => (f || '').toLowerCase().includes(q))
      ).slice(0, 6)
    }
    if (q.length === 0) {
      return pool.filter((p) => p.is_featured).slice(0, 5)
    }
    return []
  }, [q, pool])

  const showPanel = open && (q.length >= 2 || q.length === 0)
  const panelTitle = q.length >= 2 ? 'Products' : 'Popular right now'

  const close = () => { setOpen(false); setIdx(-1) }

  const pick = (p: StoreProduct) => {
    close()
    onSelectSuggestion(p)
  }

  const submit = () => {
    if (idx >= 0 && suggestions[idx]) { pick(suggestions[idx]); return }
    close()
    onSearchSubmit(search.trim(), scope)
    if (scope !== 'All') onGroupSearch(scope)
  }

  return (
    <div className="relative w-full">
      <div className={`flex items-stretch overflow-hidden rounded-full border border-[#E4DED2] bg-[#f7f5f1] transition focus-within:border-[#12161f] focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(248,146,14,0.12)] ${compact ? 'h-11' : 'h-12'}`}>
        <div className="relative flex items-center border-r border-[#E4DED2]">
          <label htmlFor={compact ? 'search-scope-mobile' : 'search-scope-desktop'} className="sr-only">Search category</label>
          <select
            id={compact ? 'search-scope-mobile' : 'search-scope-desktop'}
            value={scope}
            onChange={(e) => { setScope(e.target.value); setIdx(-1) }}
            className={`h-full cursor-pointer appearance-none bg-transparent pl-3 pr-6 text-xs font-semibold text-[#3b3a36] outline-none ${compact ? 'max-w-[104px]' : 'max-w-[150px]'}`}
          >
            <option value="All">All Categories</option>
            {TAXONOMY.map((g) => <option key={g.slug} value={g.name}>{NAV_LABELS[g.name] || g.name}</option>)}
          </select>
          <ChevronDown size={13} className="pointer-events-none absolute right-2 text-[#8a8275]" aria-hidden="true" />
        </div>
        <Search size={16} className="ml-3 shrink-0 self-center text-[#8a8275]" aria-hidden="true" />
        <input
          value={search}
          onChange={(e) => { onSearchChange(e.target.value); setOpen(true); setIdx(-1) }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 160)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); submit() }
            else if (e.key === 'Escape') close()
            else if (e.key === 'ArrowDown' && suggestions.length) { e.preventDefault(); setOpen(true); setIdx((i) => Math.min(i + 1, suggestions.length - 1)) }
            else if (e.key === 'ArrowUp' && suggestions.length) { e.preventDefault(); setIdx((i) => Math.max(i - 1, -1)) }
          }}
          placeholder={compact ? 'Search products…' : 'Search laptops, desktops, components, monitors…'}
          aria-label="Search products"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={compact ? 'search-suggestions-mobile' : 'search-suggestions-desktop'}
          aria-autocomplete="list"
          autoComplete="off"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent px-2 text-sm text-[#12161f] outline-none placeholder:text-[#8a8275]"
        />
        <button
          type="button"
          onClick={submit}
          aria-label="Search"
          className="m-1 flex shrink-0 items-center gap-1.5 rounded-full bg-[#12161f] px-4 text-xs font-bold text-white transition hover:bg-[#1c2536] sm:px-5"
        >
          <Search size={14} className="sm:hidden" />
          <span className="hidden sm:inline">Search</span>
        </button>
      </div>

      {showPanel && (
        <div
          id={compact ? 'search-suggestions-mobile' : 'search-suggestions-desktop'}
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-[#E4DED2] bg-white shadow-[0_24px_60px_-24px_rgba(18,22,31,0.45)]"
        >
          <div className="flex items-center justify-between border-b border-[#f0ebe1] px-3 py-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8a8275]">
              {panelTitle}{scope !== 'All' && q.length >= 2 ? ` in ${NAV_LABELS[scope] || scope}` : ''}
            </span>
            {q.length >= 2 && <span className="text-[10px] text-[#8a8275]">{pool.length} in catalogue</span>}
          </div>
          {suggestions.length > 0 ? (
            <ul role="listbox" className="max-h-[340px] divide-y divide-[#f0ebe1] overflow-auto">
              {suggestions.map((s, i) => (
                <li key={s.id} role="option" aria-selected={i === idx}>
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(e) => { e.preventDefault(); pick(s) }}
                    onMouseEnter={() => setIdx(i)}
                    className={`flex w-full items-center gap-3 px-3 py-2 text-left transition ${i === idx ? 'bg-[#f7f5f1]' : 'hover:bg-[#f7f5f1]/70'}`}
                  >
                    <img src={s.image} alt="" loading="lazy" decoding="async" className="h-11 w-11 shrink-0 rounded-lg border border-[#E4DED2] bg-[#faf8f4] object-contain p-1" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium text-[#12161f]">{s.name}</div>
                      <div className="truncate text-[11px] text-[#8a8275]">{s.brand} • {formatKES(s.price)}</div>
                    </div>
                    <ArrowRight size={14} className="shrink-0 text-[#c9c0b2]" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-3 py-5 text-sm text-[#8a8275]">
              {q.length >= 2 ? <>No products match “{search}”. Try a different term or category.</> : 'No featured products yet.'}
            </div>
          )}
          {q.length >= 2 && (
            <button
              type="button"
              onMouseDown={(e) => { e.preventDefault(); submit() }}
              className="flex w-full items-center justify-between border-t border-[#f0ebe1] bg-[#faf8f4] px-3 py-2.5 text-left text-xs font-semibold text-[#12161f] hover:bg-[#f4f0e8]"
            >
              <span>See all results for “{search}”</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function groupLink(g: CategoryGroup) {
  return `/shop/${g.slug}`
}

export default function StoreHeader({
  store, products, groupCounts, search, onSearchChange, onSearchSubmit, onSelectSuggestion,
  cartCount, wishlistCount, compareCount, onOpenCart, onOpenWishlist, onOpenCompare,
  onOpenTracking, onOpenQuote, onOpenDeals,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!accountOpen) return
    const onDown = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false)
    }
    const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAccountOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onEsc)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onEsc) }
  }, [accountOpen])

  const groups = useMemo(
    () => TAXONOMY.filter((g) => (groupCounts[g.name] || 0) > 0),
    [groupCounts]
  )

  const accountAction = (fn: () => void) => () => { setAccountOpen(false); fn() }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4DED2] bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
      <div className="mx-auto max-w-[1440px] px-3 sm:px-4 lg:px-6">
        {/* Primary row */}
        <div className="flex h-14 items-center gap-2 sm:h-16 sm:gap-3 lg:h-[72px] lg:gap-5">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#E4DED2] text-[#12161f] transition hover:bg-[#f4f0e8] lg:hidden"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <Link to="/" className="flex shrink-0 items-center gap-2" aria-label={`${store.name} home`}>
            <img src={store.logoUrl || '/scorptec-logo.png'} alt={store.name} className="h-7 w-auto object-contain brightness-0 lg:h-8" />
            <span className="hidden text-[13px] font-black tracking-[0.16em] text-[#12161f] sm:block">SCORPTEC</span>
          </Link>

          {/* Desktop search */}
          <div className="ml-2 hidden flex-1 justify-center lg:flex">
            <div className="w-full max-w-[820px]">
              <SearchBox
                products={products}
                search={search}
                onSearchChange={onSearchChange}
                onSearchSubmit={onSearchSubmit}
                onSelectSuggestion={onSelectSuggestion}
                onGroupSearch={(g) => onSearchSubmit(search, g)}
              />
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Wishlist, ${wishlistCount} items`}
              className="relative hidden h-10 w-10 place-items-center rounded-full border border-[#E4DED2] text-[#12161f] transition hover:border-[#c9c0b2] hover:bg-[#f4f0e8] sm:grid"
            >
              <Heart size={17} className={wishlistCount ? 'fill-[#e03a2f] text-[#e03a2f]' : ''} />
              {wishlistCount > 0 && (
                <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#e03a2f] px-1 text-[10px] font-bold text-white">{wishlistCount}</span>
              )}
            </button>

            <div className="relative hidden sm:block" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-label="Account and orders"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                className="flex h-10 items-center gap-1.5 rounded-full border border-[#E4DED2] px-2.5 text-[#12161f] transition hover:border-[#c9c0b2] hover:bg-[#f4f0e8]"
              >
                <User size={17} />
                <span className="hidden text-xs font-semibold xl:inline">Account</span>
                <ChevronDown size={12} className={`hidden text-[#8a8275] transition xl:inline ${accountOpen ? 'rotate-180' : ''}`} />
              </button>
              {accountOpen && (
                <div role="menu" className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 overflow-hidden rounded-2xl border border-[#E4DED2] bg-white p-1.5 shadow-[0_24px_60px_-24px_rgba(18,22,31,0.45)]">
                  <div className="px-2.5 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8a8275]">Guest shopping</div>
                  <button role="menuitem" type="button" onClick={accountAction(onOpenTracking)} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#12161f] hover:bg-[#f7f5f1]"><Package size={15} className="text-[#8a8275]" /> Track an order</button>
                  <button role="menuitem" type="button" onClick={accountAction(onOpenWishlist)} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#12161f] hover:bg-[#f7f5f1]"><Heart size={15} className="text-[#8a8275]" /> Wishlist {wishlistCount > 0 && <span className="ml-auto text-[11px] text-[#8a8275]">{wishlistCount}</span>}</button>
                  <button role="menuitem" type="button" onClick={accountAction(onOpenCompare)} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#12161f] hover:bg-[#f7f5f1]"><GitCompare size={15} className="text-[#8a8275]" /> Compare products {compareCount > 0 && <span className="ml-auto text-[11px] text-[#8a8275]">{compareCount}</span>}</button>
                  <button role="menuitem" type="button" onClick={accountAction(onOpenQuote)} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#12161f] hover:bg-[#f7f5f1]"><FileText size={15} className="text-[#8a8275]" /> Bulk quotation</button>
                  <div className="my-1.5 border-t border-[#f0ebe1]" />
                  <a role="menuitem" href={`tel:+${store.whatsapp}`} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#12161f] hover:bg-[#f7f5f1]"><Phone size={15} className="text-[#8a8275]" /> Call support</a>
                  <Link role="menuitem" to="/admin" onClick={() => setAccountOpen(false)} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#12161f] hover:bg-[#f7f5f1]"><ShieldCheck size={15} className="text-[#8a8275]" /> Staff sign-in</Link>
                  <p className="px-2.5 pb-1 pt-1.5 text-[10px] leading-snug text-[#8a8275]">Guest checkout only. No customer account is needed.</p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Shopping bag, ${cartCount} items`}
              className="relative flex h-10 items-center gap-2 rounded-full bg-[#f8920e] px-3.5 text-xs font-bold text-[#12161f] shadow-sm transition hover:bg-[#e07f05] sm:px-4"
            >
              <ShoppingCart size={17} />
              <span className="hidden sm:inline">Bag</span>
              {cartCount > 0 && (
                <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-white px-1.5 text-[11px] font-bold text-[#12161f]">{cartCount}</span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile search */}
        <div className="pb-2 lg:hidden">
          <SearchBox
            compact
            products={products}
            search={search}
            onSearchChange={onSearchChange}
            onSearchSubmit={onSearchSubmit}
            onSelectSuggestion={onSelectSuggestion}
            onGroupSearch={(g) => onSearchSubmit(search, g)}
          />
        </div>

        {/* Desktop category navigation */}
        <nav aria-label="Product categories" className="scrollbar-none hidden h-11 items-center gap-0.5 overflow-x-auto whitespace-nowrap border-t border-[#f0ebe1] lg:flex">
          <Link to="/shop" className="flex h-11 shrink-0 items-center gap-2 px-2 text-[12.5px] font-bold text-[#12161f] transition hover:text-[#c76a03] xl:px-3 xl:text-[13px]">
            <Menu size={15} />
            <span className="min-[1360px]:hidden">All</span>
            <span className="hidden min-[1360px]:inline">All Products</span>
          </Link>
          {groups.map((g) => (
            <div key={g.slug} className="group relative">
              <Link
                to={groupLink(g)}
                className="flex h-11 shrink-0 items-center gap-1 whitespace-nowrap px-2 text-[12.5px] font-medium text-[#3b3a36] transition hover:text-[#12161f] group-hover:text-[#12161f] group-focus-within:text-[#12161f] xl:px-3 xl:text-[13px]"
                aria-haspopup="true"
              >
                <span className="min-[1360px]:hidden">{SHORT_LABELS[g.name] || NAV_LABELS[g.name] || g.name}</span>
                <span className="hidden min-[1360px]:inline">{NAV_LABELS[g.name] || g.name}</span>
                <ChevronDown size={12} className="hidden text-[#b3aa9b] transition group-hover:rotate-180 min-[1360px]:block" />
              </Link>
              <div className="invisible absolute left-0 top-full z-50 w-[280px] translate-y-1 rounded-2xl border border-[#E4DED2] bg-white p-2 opacity-0 shadow-[0_24px_60px_-24px_rgba(18,22,31,0.45)] transition duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                <Link to={groupLink(g)} className="flex items-center justify-between rounded-xl bg-[#faf8f4] px-3 py-2 text-[13px] font-bold text-[#12161f] hover:bg-[#f4f0e8]">
                  Shop all {NAV_LABELS[g.name] || g.name}
                  <span className="text-[11px] font-medium text-[#8a8275]">{groupCounts[g.name] || 0}</span>
                </Link>
                <ul className="mt-1.5 grid gap-0.5">
                  {g.subs.map((s) => (
                    <li key={s.slug}>
                      <Link to={`/shop/${s.slug}`} className="block rounded-lg px-3 py-1.5 text-[12.5px] text-[#4a4843] transition hover:bg-[#f7f5f1] hover:text-[#12161f]">{s.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => { scrollToId('flash-deals'); onOpenDeals() }}
            className="flex h-11 shrink-0 items-center gap-1.5 px-2 text-[12.5px] font-bold text-[#d1431f] transition hover:text-[#b2361a] xl:px-3 xl:text-[13px]"
          >
            <Tag size={14} />
            <span className="min-[1360px]:hidden">Deals</span>
            <span className="hidden min-[1360px]:inline">Deals &amp; Promotions</span>
          </button>
        </nav>

        {/* Mobile category chips */}
        <nav aria-label="Product categories on mobile" className="scrollbar-none -mx-3 flex gap-1.5 overflow-x-auto border-t border-[#f0ebe1] px-3 py-2 lg:hidden">
          <button
            type="button"
            onClick={() => { scrollToId('flash-deals'); onOpenDeals() }}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#e03a2f] px-3.5 py-2 text-xs font-bold text-white"
          >
            <Tag size={12} /> Deals
          </button>
          {groups.map((g) => (
            <Link key={g.slug} to={groupLink(g)} className="shrink-0 rounded-full border border-[#E4DED2] bg-white px-3.5 py-2 text-xs font-medium text-[#3b3a36]">
              {SHORT_LABELS[g.name] || NAV_LABELS[g.name] || g.name}
            </Link>
          ))}
        </nav>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-[#E4DED2] bg-white px-4 pb-5 pt-3 shadow-lg lg:hidden">
          <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8a8275]">Shop by category</div>
          <div className="grid grid-cols-2 gap-1.5">
            {groups.map((g) => (
              <Link
                key={g.slug}
                to={groupLink(g)}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-xl border border-[#E4DED2] bg-[#faf8f4] px-3 py-2.5 text-[13px] font-semibold text-[#12161f]"
              >
                <span className="truncate">{NAV_LABELS[g.name] || g.name}</span>
                <span className="ml-1 text-[11px] font-medium text-[#8a8275]">{groupCounts[g.name] || 0}</span>
              </Link>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1.5 text-[13px] font-medium text-[#12161f]">
            <button type="button" onClick={() => { setMobileOpen(false); scrollToId('flash-deals') }} className="rounded-xl px-3 py-2 text-left hover:bg-[#f7f5f1]">Flash Deals</button>
            <button type="button" onClick={() => { setMobileOpen(false); onOpenWishlist() }} className="rounded-xl px-3 py-2 text-left hover:bg-[#f7f5f1]">Wishlist ({wishlistCount})</button>
            <button type="button" onClick={() => { setMobileOpen(false); onOpenTracking() }} className="rounded-xl px-3 py-2 text-left hover:bg-[#f7f5f1]">Track an order</button>
            <button type="button" onClick={() => { setMobileOpen(false); onOpenCompare() }} className="rounded-xl px-3 py-2 text-left hover:bg-[#f7f5f1]">Compare ({compareCount})</button>
            <button type="button" onClick={() => { setMobileOpen(false); onOpenQuote() }} className="rounded-xl px-3 py-2 text-left hover:bg-[#f7f5f1]">Bulk quotation</button>
            <a href={`tel:+${store.whatsapp}`} className="rounded-xl px-3 py-2 hover:bg-[#f7f5f1]">Call support</a>
            <button type="button" onClick={() => { setMobileOpen(false); setTimeout(() => scrollToId('itservices'), 60) }} className="rounded-xl px-3 py-2 text-left hover:bg-[#f7f5f1]">IT Services</button>
            <button type="button" onClick={() => { setMobileOpen(false); setTimeout(() => scrollToId('more'), 60) }} className="rounded-xl px-3 py-2 text-left hover:bg-[#f7f5f1]">More from Scorptec</button>
            <Link to="/admin" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-[#f7f5f1]">Staff sign-in</Link>
          </div>
          <p className="px-3 pt-2 text-[11px] leading-snug text-[#8a8275]">Guest checkout only. No customer account is needed to place an order.</p>
        </div>
      )}
    </header>
  )
}
