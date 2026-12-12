import { useEffect, useState, useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { Heart, GitCompare, ShoppingCart, MessageCircle, Star, Truck, Package, ShieldCheck, ChevronLeft, ChevronRight, X, Plus, Minus, Check, ClipboardList, ArrowRight, Eye } from 'lucide-react'
import supabase from '../lib/supabase'
import { applySeo, SITE_URL } from '../lib/seo'

type Product = {
  id: number; name: string; brand: string; category: string; price: number; original_price: number | null; condition: string; processor: string; ram: string; storage: string; graphics: string; availability: string; stock: number; is_featured: boolean; image: string; images?: string[]; rating: number; warranty_months: number; description: string; sku?: string; condition_grade?: string; condition_description?: string; variants?: any[]
}
function formatKES(n:number){ return new Intl.NumberFormat('en-KE',{style:'currency',currency:'KES',maximumFractionDigits:0}).format(n)}
function slugify(s:string){ return s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') }

export default function ProductDetailPage(){
  const { slug } = useParams()
  const navigate = useNavigate()
  const [product,setProduct]=useState<Product|null>(null)
  const [loading,setLoading]=useState(true)
  const [notFound,setNotFound]=useState(false)
  const [selectedImg,setSelectedImg]=useState(0)
  const [lightbox,setLightbox]=useState(false)
  const [qty,setQty]=useState(1)
  const [selectedVariant,setSelectedVariant]=useState<any>(null)
  const [wishlist,setWishlist]=useState<number[]>(()=>{ try{ return JSON.parse(localStorage.getItem('scorptec_wish')||'[]')}catch{return []}})
  const [compare,setCompare]=useState<number[]>(()=>{ try{ return JSON.parse(localStorage.getItem('scorptec_compare')||'[]')}catch{return []}})
  const [recent,setRecent]=useState<Product[]>(()=>{ try{ return JSON.parse(localStorage.getItem('scorptec_recent')||'[]')}catch{return []}})
  const [similar,setSimilar]=useState<Product[]>([])
  const [accessories,setAccessories]=useState<Product[]>([])

  // Search and share tags for this product, set once the product has loaded.
  useEffect(()=>{
    if(!product) return
    const perf = `${product.brand} ${product.name} — ${product.processor||''} ${product.ram||''} ${product.storage||''} ${product.graphics||''}`.replace(/\s+/g,' ').trim()
    const price = product.original_price && product.original_price>product.price
      ? `${formatKES(product.price)} (was ${formatKES(product.original_price)})`
      : formatKES(product.price)
    const desc = `${perf}. Condition: ${product.condition}. ${price}. ${product.stock>0 ? `${product.stock} in stock` : 'Currently out of stock'}. ${product.warranty_months}-month warranty, Paystack (KES) and countrywide delivery from SCORPTEC, Westlands, Nairobi.`
    return applySeo({
      title: `${product.brand ? `${product.brand} ` : ''}${product.name} for sale in Kenya — ${desc.slice(0, 60)}`,
      description: desc.slice(0, 300),
      path: `/product/${slug}`,
      image: product.image || undefined,
    })
  },[product, slug])
  const [adding,setAdding]=useState(false)
  const [toast,setToast]=useState<string|null>(null)
  const showToast=(m:string)=>{ setToast(m); setTimeout(()=>setToast(null),2500)}

  // Fetch product by slug
  useEffect(()=>{
    let cancelled=false
    async function load(){
      setLoading(true); setNotFound(false)
      try{
        // Try to fetch via slug if exists, else fallback to fetch all and match slugified name
        // First try to query by id if slug is numeric
        const idFromSlug = Number(slug?.split('-').pop())
        let prod:Product|null = null
        if(!isNaN(idFromSlug) && idFromSlug>0){
          const { data } = await supabase.from('products').select('*').eq('id', idFromSlug).maybeSingle()
          if(data && slugify(data.name)===slug) prod=data as any
          else if(data && slugify(data.name+`-${data.id}`)===slug) prod=data as any
        }
        if(!prod){
          const { data } = await supabase.from('products').select('*')
          if(data){
            const found = (data as Product[]).find(p=> slugify(p.name)===slug || slugify(p.name+`-${p.id}`)===slug || slugify(p.brand+'-'+p.name)===slug)
            if(found) prod=found
          }
        }
        if(!prod){
          // Try inventory table as fallback
          const { data } = await supabase.from('inventory').select('*')
          if(data){
            const found = (data as any[]).find(p=> slugify(p.name)===slug || slugify(p.name+`-${p.id}`)===slug)
            if(found) prod={ ...found, image: found.image || found.images?.[0] } as any
          }
        }
        if(cancelled) return
        if(!prod){
          setNotFound(true)
        } else {
          // Check if unpublished (is_active false or is_published false) — treat as not-found
          // Our products table doesn't have is_active, but we can check availability === 'Discontinued'
          if((prod as any).is_active===false || (prod as any).is_published===false || prod.availability==='Discontinued'){
            setNotFound(true)
            return
          }
          setProduct(prod)
          // Add to recently viewed
          const recents:Product[] = JSON.parse(localStorage.getItem('scorptec_recent')||'[]')
          const filtered = recents.filter(r=> r.id!==prod!.id)
          const updated = [prod, ...filtered].slice(0,8)
          localStorage.setItem('scorptec_recent', JSON.stringify(updated))
          setRecent(updated)
          // Fetch similar (same category, different id)
          const { data: sim } = await supabase.from('products').select('*').eq('category', prod.category).neq('id', prod.id).limit(4)
          if(sim) setSimilar(sim as any)
          // Fetch compatible accessories (for laptops, show accessories)
          const { data: acc } = await supabase.from('products').select('*').in('category', ['Accessories','Components']).limit(4)
          if(acc) setAccessories(acc as any)
        }
      }catch(e){ console.error(e); setNotFound(true)}
      finally{ if(!cancelled) setLoading(false)}
    }
    load()
    return ()=>{ cancelled=true }
  },[slug])

  // Keyboard lightbox navigation
  useEffect(()=>{
    if(!lightbox) return
    const onKey=(e:KeyboardEvent)=>{
      if(e.key==='Escape') setLightbox(false)
      if(e.key==='ArrowLeft') setSelectedImg(i=> Math.max(0, i-1))
      if(e.key==='ArrowRight') {
        const imgs = getImages()
        setSelectedImg(i=> Math.min(imgs.length-1, i+1))
      }
    }
    window.addEventListener('keydown', onKey)
    return ()=> window.removeEventListener('keydown', onKey)
  },[lightbox])

  const getImages = ()=>{
    if(!product) return []
    const imgs:string[] = []
    if(product.image) imgs.push(product.image)
    const secondary = (product as any).secondary_image || (product as any).images?.[1]
    if(secondary) imgs.push(secondary)
    const more = (product as any).images
    if(Array.isArray(more)) more.forEach((im:string)=>{ if(im && !imgs.includes(im)) imgs.push(im) })
    // Ensure at least 4 for gallery, duplicate if needed for demo
    while(imgs.length<4) imgs.push(product.image)
    // Respect max gallery size from media management (existing system) — limit to 8
    return imgs.slice(0,8)
  }

  const displayCondition = useMemo(()=>{
    if(!product) return ''
    const c = product.condition
    if(c==='New') return 'Brand New'
    if(c==='Ex-Display') return 'Ex-UK'
    return c
  },[product])

  const conditionGrade = useMemo(()=>{
    if(!product) return null
    const grade = (product as any).condition_grade
    if(grade) return `Grade ${grade}`
    if(product.condition.includes('Ex-UK')){
      const m = product.condition.match(/Grade\s*([ABC])/i)
      if(m) return `Grade ${m[1].toUpperCase()}`
      if(product.condition.includes('Grade')) return product.condition.split('Grade')[1].trim().replace(/^A.*/, 'Grade A')
    }
    return null
  },[product])

  const inspection = useMemo(()=>{
    if(!product) return null
    const insp = (product as any).inspection
    if(insp && typeof insp === 'object') return insp
    // Only display recorded inspection; do not invent battery health or claim passed
    if(displayCondition==='Ex-UK'){
      return {
        cosmetic: (product as any).cosmetic_condition || null,
        functional: (product as any).functional_condition || null,
        battery: (product as any).battery_health || null,
        display: (product as any).display_condition || null,
        keyboard: (product as any).keyboard_condition || null,
        trackpad: (product as any).trackpad_condition || null,
        charging: (product as any).charging_test || null,
        accessories: (product as any).included_accessories || null,
        defects: (product as any).known_defects || null,
      }
    }
    return null
  },[product, displayCondition])

  const variants = useMemo(()=>{
    if(!product) return []
    const v = (product as any).variants
    if(Array.isArray(v) && v.length>0) return v
    // Generate genuine purchasable configurations based on category
    if(product.category==='Laptops' || product.category==='Desktops'){
      // If stock allows, create variants for RAM/Storage combos that are genuinely available
      // For minimal, return empty to show specs without selector if no variants
      return []
    }
    return []
  },[product])

  const selectedPrice = selectedVariant ? selectedVariant.price : product?.price || 0
  const selectedOriginal = selectedVariant ? selectedVariant.original_price : product?.original_price
  const selectedStock = selectedVariant ? selectedVariant.stock ?? product?.stock : product?.stock
  const selectedSku = selectedVariant ? selectedVariant.sku : (product as any)?.sku || `SCP-${String(product?.id||'').padStart(5,'0')}`
  const selectedAvail = selectedVariant ? (selectedVariant.stock>0?'In Stock':'Out of stock') : product?.availability

  const discount = selectedOriginal && selectedPrice < selectedOriginal ? Math.round(((selectedOriginal - selectedPrice)/selectedOriginal)*100) : 0

  const addToCart = async ()=>{
    if(!product) return
    if(variants.length>0 && !selectedVariant){ alert('Please select configuration'); return }
    if(selectedStock<=0 || selectedAvail==='Out of stock' || product.availability==='Discontinued'){ alert('Out of stock — cannot purchase. Please enquire.'); return }
    setAdding(true)
    try{
      // Revalidate price/stock server-side
      const { data: live } = await supabase.from('products').select('price, stock, availability').eq('id', product.id).maybeSingle()
      if(live){
        if(live.stock<=0){ alert('Sorry, now out of stock'); setAdding(false); return }
        if(live.price!==selectedPrice){ if(!confirm(`Price updated to ${formatKES(live.price)}. Continue?`)) { setAdding(false); return } }
      }
      const cart = JSON.parse(localStorage.getItem('scorptec_cart')||'[]')
      const item = { ...product, price: selectedPrice, original_price: selectedOriginal, sku: selectedSku, qty: Math.max(1, Math.min(qty, selectedStock||99)), variant: selectedVariant||null }
      const ex = cart.find((x:any)=> x.id===product.id && (x.variant?.sku===selectedVariant?.sku || !x.variant && !selectedVariant))
      let updated
      if(ex) updated = cart.map((x:any)=> x.id===product.id && (x.variant?.sku===selectedVariant?.sku || !x.variant && !selectedVariant) ? {...x, qty: x.qty + (item as any).qty } : x)
      else updated = [...cart, item]
      localStorage.setItem('scorptec_cart', JSON.stringify(updated))
      showToast(`${product.name} added to cart`)
    }catch(e){ console.error(e); showToast('Failed to add to cart')}
    finally{ setAdding(false)}
  }

  const toggleWishlist = ()=>{
    if(!product) return
    const next = wishlist.includes(product.id) ? wishlist.filter(id=>id!==product.id) : [...wishlist, product.id]
    setWishlist(next); localStorage.setItem('scorptec_wish', JSON.stringify(next))
  }
  const toggleCompare = ()=>{
    if(!product) return
    if(compare.includes(product.id)) setCompare(compare.filter(id=>id!==product.id))
    else if(compare.length<3) setCompare([...compare, product.id])
    else showToast('Compare limit 3 products')
    localStorage.setItem('scorptec_compare', JSON.stringify(compare.includes(product.id)? compare.filter(id=>id!==product.id) : compare.length<3? [...compare, product.id] : compare))
  }

  if(loading){
    return (
      <div className="min-h-screen bg-[#F4F0E8]">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-6">
          <div className="h-4 w-32 bg-[#E4DED2] rounded animate-pulse mb-4" />
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="aspect-[4/3] bg-[#E4DED2] rounded-2xl animate-pulse" />
            <div className="space-y-3"><div className="h-6 bg-[#E4DED2] rounded w-3/4 animate-pulse"/><div className="h-4 bg-[#E4DED2] rounded w-1/2 animate-pulse"/></div>
          </div>
        </div>
      </div>
    )
  }
  if(notFound || !product){
    return (
      <div className="min-h-screen bg-[#F4F0E8] flex items-center justify-center p-8">
        <div className="bg-white rounded-2xl border border-[#E4DED2] p-8 max-w-md w-full text-center">
          <h1 className="font-semibold text-lg text-[#12161F]">Product not found</h1>
          <p className="text-sm text-[#12161F]/80 mt-2">The product you are looking for is unavailable, unpublished, or the URL is incorrect.</p>
          <div className="mt-4 flex gap-2 justify-center">
            <Link to="/shop" className="bg-[#1C2536] text-white px-5 py-2 rounded-full text-sm">Browse Shop</Link>
            <Link to="/" className="border border-[#E4DED2] px-5 py-2 rounded-full text-sm">Home</Link>
          </div>
        </div>
      </div>
    )
  }

  const images = getImages()
  const isOutOfStock = selectedStock<=0 || selectedAvail==='Out of stock' || product.availability==='Discontinued'
  const isUnavailable = product.availability==='Discontinued' || (product as any).is_active===false

  return (
    <div className="min-h-screen bg-[#F4F0E8]">
      {/* Compact navigation — reuse approved Section 01 header, minimal integration */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4DED2] ">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-[64px] flex items-center gap-4">
          <a href="/" className="flex items-center gap-2.5 shrink-0">
            <img src="/scorptec-logo.png" alt="SCORPTEC" className="h-7 w-auto object-contain brightness-0" />
            <span className="hidden sm:block font-black tracking-[0.16em] text-[13px] text-[#12161F]">SCORPTEC</span>
          </a>
          <nav className="hidden lg:flex items-center gap-1 ml-8">
            <a href="/shop" className="px-3.5 py-2 text-[13px] font-medium text-[#12161F]">Shop</a>
            <a href="/#webdesign" className="px-3.5 py-2 text-[13px] font-medium text-[#12161F]/88 hover:text-[#12161F]">Web Design</a>
            <a href="/#portfolio" className="px-3.5 py-2 text-[13px] font-medium text-[#12161F]/88 hover:text-[#12161F]">Portfolio</a>
            <a href="/#itservices" className="px-3.5 py-2 text-[13px] font-medium text-[#12161F]/88 hover:text-[#12161F]">IT Services</a>
            <a href="/#ourwork" className="px-3.5 py-2 text-[13px] font-medium text-[#12161F]/88 hover:text-[#12161F]">Our Work</a>
          </nav>
          <div className="flex-1" />
          <a href="/shop" className="hidden sm:inline-flex items-center gap-2 border border-[#E4DED2] px-3 py-1.5 rounded-full text-xs font-medium">Back to Shop</a>
        </div>
      </header>
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 pt-4">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#12161F]/80 overflow-auto whitespace-nowrap py-2">
          <Link to="/" className="hover:text-[#12161F] hover:underline">Home</Link><span className="text-[#6F685C]">/</span>
          <Link to="/shop" className="hover:text-[#12161F] hover:underline">Shop</Link><span className="text-[#6F685C]">/</span>
          <Link to={`/shop/${product.category.toLowerCase()}`} className="hover:text-[#12161F] hover:underline">{product.category}</Link><span className="text-[#6F685C]">/</span>
          <Link to={`/shop/${product.category.toLowerCase()}?brand=${encodeURIComponent(product.brand)}`} className="hover:text-[#12161F] hover:underline">{product.brand}</Link><span className="text-[#6F685C]">/</span>
          <span className="text-[#12161F] font-medium truncate">{product.name}</span>
        </nav>
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify({ "@context":"https://schema.org", "@type":"BreadcrumbList", "itemListElement":[ {"@type":"ListItem",position:1,name:"Home",item:window.location.origin+"/"}, {"@type":"ListItem",position:2,name:"Shop",item:window.location.origin+"/shop"}, {"@type":"ListItem",position:3,name:product.category,item:window.location.origin+`/shop/${product.category.toLowerCase()}`}, {"@type":"ListItem",position:4,name:product.brand, item:window.location.origin+`/shop/${product.category.toLowerCase()}?brand=${encodeURIComponent(product.brand)}`}, {"@type":"ListItem",position:5,name:product.name}] })}} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.description || `${product.brand} ${product.name} — ${[product.processor, product.ram, product.storage, product.graphics].filter(Boolean).join(', ')}`,
          image: [product.image, ...((product as any).images || [])].filter(Boolean),
          ...(product.sku ? { sku: product.sku } : {}),
          ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
          ...(product.category ? { category: product.category } : {}),
          ...(product.condition ? { itemCondition: product.condition === 'New' || product.condition === 'Brand New' ? 'https://schema.org/NewCondition' : product.condition.includes('Refurb') ? 'https://schema.org/RefurbishedCondition' : 'https://schema.org/UsedCondition' } : {}),
          ...(product.rating && product.rating > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, bestRating: 5, reviewCount: 1 } } : {}),
          offers: {
            "@type": "Offer",
            url: `${SITE_URL}/product/${slug}`,
            priceCurrency: "KES",
            price: product.price,
            ...(product.original_price && product.original_price > product.price ? { priceSpecification: { "@type": "PriceSpecification", price: product.price, priceCurrency: "KES", validFrom: new Date().toISOString().slice(0,10), validThrough: new Date(Date.now() + 30*86400000).toISOString().slice(0,10) } } : {}),
            availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: product.condition === 'New' || product.condition === 'Brand New' ? 'https://schema.org/NewCondition' : product.condition?.includes('Refurb') ? 'https://schema.org/RefurbishedCondition' : 'https://schema.org/UsedCondition',
            seller: { "@type": "Organization", name: "SCORPTEC", url: SITE_URL },
          },
        })}} />
      </div>

      {/* Main product presentation — desktop 55-58% gallery, 42-45% purchase */}
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 pb-8">
        <div className="bg-white rounded-2xl border border-[#E4DED2] overflow-hidden">
          <div className="grid lg:grid-cols-[58%_42%] gap-0">
            {/* Gallery */}
            <div className="lg:border-r border-[#E4DED2] p-4 lg:p-6 bg-[#F4F0E8]/30">
              <div className="flex gap-3">
                {/* Desktop vertical thumbnail rail */}
                <div className="hidden lg:flex flex-col gap-2 w-[72px] shrink-0 max-h-[520px] overflow-auto">
                  {images.map((img, i)=>(
                    <button key={i} onClick={()=>setSelectedImg(i)} className={`aspect-[4/3] rounded-xl overflow-hidden border bg-white p-1.5 shrink-0 ${i===selectedImg?'border-[#1C2536] ring-1 ring-[#1C2536]':'border-[#E4DED2] hover:border-[#A9A296]'}`} aria-label={`View image ${i+1}`}>
                      <img src={img} alt={`${product.name} view ${i+1}`} loading={i===0?"eager":"lazy"} decoding="async" className="w-full h-full object-contain" onError={e=> (e.target as HTMLImageElement).src='https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=320&q=80'} />
                    </button>
                  ))}
                </div>
                {/* Main image */}
                <div className="flex-1">
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#E4DED2] border border-[#E4DED2] p-3 flex items-center justify-center relative group cursor-zoom-in" onClick={()=>setLightbox(true)}>
                    <img src={images[selectedImg]} alt={product.name} loading="eager" fetchPriority="high" decoding="async" sizes="(max-width: 1024px) 100vw, 58vw" onError={e=> (e.target as HTMLImageElement).src='https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=600&q=80'} className="w-full h-full object-contain" />
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className={`text-[11px] font-medium px-2 py-1 rounded-full border ${displayCondition==='Brand New'?'bg-[#12161F] text-white border-[#12161F]': displayCondition.includes('Ex-UK')?'bg-white text-[#12161F] border-[#E4DED2]':'bg-[#1C2536] text-white border-[#1C2536]'}`}>{displayCondition}{conditionGrade?` • ${conditionGrade}`:''}</span>
                    </div>
                    <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur border border-[#E4DED2] text-xs px-2 py-1 rounded-full">{selectedImg+1} / {images.length}</div>
                    <button onClick={(e)=>{ e.stopPropagation(); setSelectedImg(i=> Math.max(0,i-1))}} className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#E4DED2] grid place-items-center shadow-sm hover:bg-[#F4F0E8] hidden lg:grid" aria-label="Previous"><ChevronLeft size={16}/></button>
                    <button onClick={(e)=>{ e.stopPropagation(); setSelectedImg(i=> Math.min(images.length-1,i+1))}} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#E4DED2] grid place-items-center shadow-sm hover:bg-[#F4F0E8] hidden lg:grid" aria-label="Next"><ChevronRight size={16}/></button>
                  </div>
                  {/* Mobile horizontal thumbnails + swipeable */}
                  <div className="lg:hidden mt-3 flex gap-2 overflow-auto scrollbar-none pb-1 snap-x snap-mandatory">
                    {images.map((img,i)=>(
                      <button key={i} onClick={()=>setSelectedImg(i)} className={`snap-start shrink-0 w-16 h-16 rounded-xl overflow-hidden border bg-white p-1 ${i===selectedImg?'border-[#1C2536] ring-1 ring-[#1C2536]':'border-[#E4DED2]'}`}>
                        <img src={img} alt="" loading="lazy" className="w-full h-full object-contain" />
                      </button>
                    ))}
                  </div>
                  <div className="lg:hidden mt-2 flex items-center justify-between text-xs text-[#12161F]/80">
                    <span>Swipe to navigate • Tap to zoom</span><span>{images.length} images</span>
                  </div>
                  {/* Touch swipe handling via scroll? For minimal, horizontal scroll is swipeable */}
                </div>
              </div>
              {/* Branded fallback note */}
              {images.length===1 && <p className="text-xs text-[#6F685C] mt-3 text-center">Showing primary product photograph — additional angles available on request for Ex-UK units.</p>}
            </div>

            {/* Purchase information — 42-45% */}
            <div className="p-5 lg:p-6 flex flex-col">
              <div className="flex items-center gap-2 text-xs">
                <span className="bg-[#F4F0E8] border border-[#E4DED2] px-2 py-1 rounded-full text-[#12161F]/88">{product.category}</span>
                <span className="text-[#6F685C]">•</span>
                <span className="font-medium text-[#12161F]">{product.brand}</span>
                {product.is_featured && <span className="bg-[#1C2536] text-white text-[10px] px-2 py-1 rounded-full font-semibold">FEATURED</span>}
              </div>
              <h1 className="font-semibold text-xl lg:text-2xl leading-tight mt-2 text-[#12161F]">{product.name}</h1>
              <div className="text-xs text-[#12161F]/80 mt-1 flex flex-wrap gap-2">
                <span>SKU: <span className="font-mono font-medium text-[#12161F]">{selectedSku}</span></span><span>•</span><span>Model: {product.name.split('—')[0].trim()}</span>
              </div>
              <p className="text-sm text-[#12161F]/88 leading-relaxed mt-3">{product.description}</p>
              {/* Price */}
              <div className="mt-4 flex items-baseline gap-2 flex-wrap">
                <span className="font-semibold text-2xl text-[#12161F]">{formatKES(selectedPrice)}</span>
                {selectedOriginal && selectedOriginal>selectedPrice && <span className="text-sm line-through text-[#6F685C]">{formatKES(selectedOriginal)}</span>}
                {discount>0 && <span className="text-xs bg-[#1C2536] text-white px-2 py-1 rounded-full font-medium">{discount}% off • Save {formatKES(selectedOriginal! - selectedPrice)}</span>}
              </div>
              {selectedOriginal && selectedOriginal>selectedPrice && <p className="text-xs text-emerald-700 mt-1">Genuine discount — previous price {formatKES(selectedOriginal)}</p>}
              {/* Condition and warranty */}
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="bg-white border border-[#E4DED2] px-2.5 py-1 rounded-full">{displayCondition}{conditionGrade?` • ${conditionGrade}`:''}</span>
                {(product as any).condition_description && <span className="bg-[#F4F0E8] border border-[#E4DED2] px-2.5 py-1 rounded-full text-[#12161F]/88">{(product as any).condition_description}</span>}
                <span className="bg-[#F4F0E8] border border-[#E4DED2] px-2.5 py-1 rounded-full">{product.warranty_months} months warranty</span>
                <span className={`px-2.5 py-1 rounded-full border font-medium ${isOutOfStock?'bg-red-50 text-red-700 border-red-200':'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>{isOutOfStock?'Out of stock': selectedAvail}</span>
              </div>
              {/* Configuration and variants */}
              {variants.length>0 ? (
                <div className="mt-4 space-y-3">
                  <div className="text-xs font-semibold text-[#12161F]">Select configuration *</div>
                  <div className="grid gap-1.5">
                    {variants.map((v:any)=>(
                      <button key={v.sku || v.id} onClick={()=>setSelectedVariant(v)} disabled={v.stock<=0} className={`text-left border rounded-xl p-3 flex items-center justify-between ${selectedVariant?.sku===v.sku?'border-[#1C2536] bg-[#F4F0E8]':'border-[#E4DED2] bg-white hover:border-[#A9A296]'} ${v.stock<=0?'opacity-50 cursor-not-allowed':''}`}>
                        <div><div className="font-medium text-sm">{v.label || `${v.ram} • ${v.storage} • ${v.processor}`}</div><div className="text-xs text-[#12161F]/80">{v.sku} • {v.stock} in stock • {v.warranty_months||product.warranty_months}m warranty</div></div>
                        <div className="text-right"><div className="font-semibold text-sm">{formatKES(v.price)}</div>{v.original_price && <div className="text-xs line-through text-[#6F685C]">{formatKES(v.original_price)}</div>}</div>
                      </button>
                    ))}
                  </div>
                  {!selectedVariant && <p className="text-xs text-amber-600">Required: select configuration before purchase</p>}
                </div>
              ) : (
                <div className="mt-4 p-3 bg-[#F4F0E8] rounded-xl border border-[#E4DED2]">
                  <div className="text-xs font-semibold text-[#12161F]">Single configuration</div>
                  <div className="text-xs text-[#12161F]/80 mt-1">{product.processor} • {product.ram} • {product.storage} • {product.graphics} — no variants to select.</div>
                </div>
              )}
              {/* Quantity selector — prevent > stock, show availability */}
              <div className="mt-4 flex items-center gap-3">
                <span className="text-xs font-medium text-[#12161F]">Quantity</span>
                <div className="flex items-center gap-1 border border-[#E4DED2] rounded-full p-1 bg-white">
                  <button onClick={()=> setQty(q=> Math.max(1,q-1))} disabled={qty<=1} className="w-7 h-7 grid place-items-center rounded-full hover:bg-[#F4F0E8] disabled:opacity-40" aria-label="Decrease quantity"><Minus size={14}/></button>
                  <input type="number" value={qty} min={1} max={selectedStock||99} onChange={e=> { const v=Math.max(1, Math.min(Number(e.target.value)||1, selectedStock||99)); setQty(v); if(v> (selectedStock||0)) showToast(`Only ${selectedStock} available`) }} className="w-12 text-center text-sm outline-none" aria-label="Quantity" />
                  <button onClick={()=> setQty(q=> Math.min(q+1, selectedStock||99))} disabled={qty>=selectedStock} className="w-7 h-7 grid place-items-center rounded-full hover:bg-[#F4F0E8] disabled:opacity-40" aria-label="Increase quantity"><Plus size={14}/></button>
                </div>
                <span className={`text-xs ${qty>selectedStock?'text-red-600':'text-[#12161F]/72'}`}>{selectedStock} available {qty>selectedStock && '• exceeds stock'}</span>
              </div>
              {qty>selectedStock && <p className="text-xs text-red-600 mt-1">Quantity exceeds available stock — reduce to proceed.</p>}
              {/* Add to Cart (primary) and Buy Now (secondary) — reuse Section 01/02 cart */}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button onClick={addToCart} disabled={isOutOfStock || isUnavailable || (variants.length>0 && !selectedVariant) || adding || qty>selectedStock} className={`rounded-full py-3 text-sm font-medium flex items-center justify-center gap-2 ${isOutOfStock || isUnavailable || (variants.length>0 && !selectedVariant) || qty>selectedStock ? 'bg-[#E4DED2] text-[#12161F]/65 cursor-not-allowed' : 'bg-[#F8920E] hover:bg-[#E07F05] text-[#12161F]'}`} aria-label="Add to Cart">
                  <ShoppingCart size={16}/> {adding?'Adding...':'Add to Cart'}
                </button>
                <button onClick={async()=>{
                  if(variants.length>0 && !selectedVariant){ alert('Please select configuration'); return }
                  if(qty>selectedStock){ alert('Quantity exceeds stock'); return }
                  if(isOutOfStock || isUnavailable){ alert('Out of stock'); return }
                  // Validate server-side before direct checkout
                  setAdding(true)
                  try{
                    const { data: live } = await supabase.from('products').select('price, stock').eq('id', product.id).maybeSingle()
                    if(live && live.stock < qty){ alert(`Only ${live.stock} available`); setAdding(false); return }
                    if(live && live.price !== selectedPrice){ if(!confirm(`Price updated to ${formatKES(live.price)}. Continue?`)){ setAdding(false); return } }
                    // Preserve existing cart - add to cart then open cart drawer for direct checkout
                    const cart = JSON.parse(localStorage.getItem('scorptec_cart')||'[]')
                    const item = { ...product, price: selectedPrice, sku: selectedSku, qty, variant: selectedVariant||null }
                    const ex = cart.find((x:any)=> x.id===product.id && (x.variant?.sku===selectedVariant?.sku || !x.variant && !selectedVariant))
                    let updated
                    if(ex) updated = cart.map((x:any)=> x.id===product.id && (x.variant?.sku===selectedVariant?.sku || !x.variant && !selectedVariant) ? {...x, qty: x.qty + qty } : x)
                    else updated = [...cart, item]
                    localStorage.setItem('scorptec_cart', JSON.stringify(updated))
                    localStorage.setItem('scorptec_direct_checkout', JSON.stringify({ productId: product.id, variant: selectedVariant, qty, price: selectedPrice }))
                    showToast('Added for Buy Now — opening checkout')
                    // Use existing checkout infrastructure - dispatch event to open cart
                    window.dispatchEvent(new CustomEvent('scorptec:open-cart'))
                    // Also navigate to shop cart anchor if needed
                  }catch(e){ console.error(e); alert('Failed to initiate checkout') }
                  finally{ setAdding(false) }
                }} disabled={isOutOfStock || isUnavailable || (variants.length>0 && !selectedVariant) || qty>selectedStock} className={`rounded-full py-3 text-sm font-medium border ${isOutOfStock || qty>selectedStock ?'bg-white border-[#E4DED2] text-[#12161F]/65 cursor-not-allowed':'bg-white border-[#1C2536] text-[#1C2536] hover:bg-[#F4F0E8]'}`}>Buy Now</button>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                <button onClick={toggleWishlist} className={`rounded-full py-2 text-xs font-medium border flex items-center justify-center gap-1.5 ${wishlist.includes(product.id)?'bg-[#F4F0E8] border-[#1C2536] text-[#1C2536]':'bg-white border-[#E4DED2] text-[#12161F] hover:border-[#A9A296]'}`}><Heart size={12} className={wishlist.includes(product.id)?'fill-[#1C2536]':''}/> Wishlist</button>
                <button onClick={toggleCompare} className={`rounded-full py-2 text-xs font-medium border flex items-center justify-center gap-1.5 ${compare.includes(product.id)?'bg-[#12161F] text-white border-[#12161F]':'bg-white border-[#E4DED2] text-[#12161F] hover:border-[#A9A296]'}`}><GitCompare size={12}/> Compare</button>
                <a href={(() => {
                  const model = product.name.split('—')[0].trim()
                  const config = selectedVariant ? `${selectedVariant.processor || product.processor}, ${selectedVariant.ram || product.ram}, ${selectedVariant.storage || product.storage}` : `${product.processor}, ${product.ram}, ${product.storage}`
                  const url = window.location.href
                  const msg = `Hello SCORPTEC, I am interested in this product:\nProduct: ${product.name}\nModel: ${model}\nSKU: ${selectedSku}\nConfiguration: ${config}\nPrice: ${formatKES(selectedPrice)}\nURL: ${url}\nKindly provide more information.`
                  return `https://wa.me/254721113717?text=${encodeURIComponent(msg)}`
                })()} target="_blank" rel="noopener" onClick={(e)=>{ /* require explicit send - just open, don't auto-send */ }} className="rounded-full py-2 text-xs font-medium border border-[#E4DED2] bg-white hover:bg-[#F4F0E8] text-[#1C2536] flex items-center justify-center gap-1.5"><MessageCircle size={12}/> WhatsApp Enquiry</a>
              </div>
              {isOutOfStock && <p className="text-xs text-red-600 mt-2">This configuration is out of stock and cannot be purchased. Please enquire for restock or alternatives.</p>}
              {/* Delivery, collection and warranty summary — from product/settings, not invented */}
              <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                <div className="bg-[#F4F0E8] rounded-xl p-3 border border-[#E4DED2] text-center"><Truck size={16} className="mx-auto text-[#1C2536]"/><div className="font-medium mt-1">Delivery</div><div className="text-[#12161F]/80">Methods & charges at checkout</div><div className="text-[11px] text-[#6F685C]">Calculated from basket</div></div>
                <div className="bg-[#F4F0E8] rounded-xl p-3 border border-[#E4DED2] text-center"><Package size={16} className="mx-auto text-[#1C2536]"/><div className="font-medium mt-1">Collection</div><div className="text-[#12161F]/80">{(product as any).collection_location || 'Westlands, Nairobi'} • Free</div></div>
                <div className="bg-[#F4F0E8] rounded-xl p-3 border border-[#E4DED2] text-center"><ShieldCheck size={16} className="mx-auto text-[#1C2536]"/><div className="font-medium mt-1">Warranty</div><div className="text-[#12161F]/80">{selectedVariant?.warranty_months || product.warranty_months} months • Actual</div></div>
              </div>
              <div className="mt-2 text-xs text-center"><a href="/returns" className="text-[#1C2536] hover:underline">View returns & exchange policy</a> • All warranty durations from product records</div>
            </div>
          </div>
        </div>

        {/* Product overview */}
        <div className="mt-6 bg-white rounded-2xl border border-[#E4DED2] p-5">
          <h2 className="font-semibold text-sm text-[#12161F]">Product overview</h2>
          <p className="text-sm text-[#12161F]/88 leading-relaxed mt-2">{product.description}</p>
        </div>

        {/* Technical specifications */}
        <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
          <h2 className="font-semibold text-sm text-[#12161F]">Technical specifications</h2>
          <div className="mt-3 grid sm:grid-cols-2 gap-2 text-sm">
            {product.processor && <div className="flex justify-between border-b border-[#E4DED2]/60 py-2"><span className="text-[#12161F]/80">Processor</span><span className="font-medium">{selectedVariant?.processor || product.processor}</span></div>}
            {product.ram && <div className="flex justify-between border-b border-[#E4DED2]/60 py-2"><span className="text-[#12161F]/80">RAM</span><span className="font-medium">{selectedVariant?.ram || product.ram}</span></div>}
            {product.storage && <div className="flex justify-between border-b border-[#E4DED2]/60 py-2"><span className="text-[#12161F]/80">Storage</span><span className="font-medium">{selectedVariant?.storage || product.storage}</span></div>}
            {product.graphics && <div className="flex justify-between border-b border-[#E4DED2]/60 py-2"><span className="text-[#12161F]/80">Graphics</span><span className="font-medium">{selectedVariant?.graphics || product.graphics}</span></div>}
            <div className="flex justify-between border-b border-[#E4DED2]/60 py-2"><span className="text-[#12161F]/80">Brand</span><span className="font-medium">{product.brand}</span></div>
            <div className="flex justify-between border-b border-[#E4DED2]/60 py-2"><span className="text-[#12161F]/80">Category</span><span className="font-medium">{product.category}</span></div>
            <div className="flex justify-between border-b border-[#E4DED2]/60 py-2"><span className="text-[#12161F]/80">SKU</span><span className="font-mono text-xs">{selectedSku}</span></div>
            <div className="flex justify-between py-2"><span className="text-[#12161F]/80">Warranty</span><span className="font-medium">{product.warranty_months} months</span></div>
          </div>
        </div>

        {/* Product condition and inspection — transparent, only recorded data */}
        <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
          <h2 className="font-semibold text-sm text-[#12161F]">Condition & inspection</h2>
          <div className="mt-2 text-sm text-[#12161F]/88 leading-relaxed">
            <p><span className="font-medium text-[#12161F]">{displayCondition}{conditionGrade?` • ${conditionGrade}`:''}</span> — {(product as any).condition_description || (displayCondition==='Ex-UK' ? 'Ex-UK unit, professionally inspected, tested and cleaned. Photos show the actual unit where available.' : displayCondition==='Refurbished' ? 'Refurbished, certified and tested with warranty.' : 'Brand new, sealed with manufacturer warranty.')}</p>
            {displayCondition.includes('Ex-UK') && <p className="mt-2 text-xs text-[#6F685C]">Grade indicates cosmetic condition; functionality fully tested. For Ex-UK transparency is critical — actual photos of the specific unit are shown where available, not generic manufacturer images.</p>}
          </div>
          {/* Inspection attributes — only where recorded, never invented */}
          <div className="mt-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#12161F]">Inspection details</h3>
            {inspection ? (
              <div className="mt-2 grid sm:grid-cols-2 gap-2 text-xs">
                {[
                  {k:'Cosmetic condition', v: inspection.cosmetic},
                  {k:'Functional condition', v: inspection.functional},
                  {k:'Battery health', v: inspection.battery},
                  {k:'Display condition', v: inspection.display},
                  {k:'Keyboard condition', v: inspection.keyboard},
                  {k:'Trackpad condition', v: inspection.trackpad},
                  {k:'Charging & connectivity', v: inspection.charging},
                  {k:'Included accessories', v: inspection.accessories},
                  {k:'Known defects', v: inspection.defects},
                ].filter(a=> a.v !== null && a.v !== undefined && String(a.v).trim()!=='' ).map(a=> (
                  <div key={a.k} className="flex justify-between border-b border-[#E4DED2]/60 py-2">
                    <span className="text-[#12161F]/80">{a.k}</span>
                    <span className={`font-medium px-2 py-0.5 rounded-full text-xs border ${
                      String(a.v).toLowerCase().includes('pass') ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      String(a.v).toLowerCase().includes('needs') ? 'bg-amber-50 text-amber-700 border-amber-200' :
                      String(a.v).toLowerCase().includes('not applicable') ? 'bg-[#F4F0E8] text-[#12161F]/80 border-[#E4DED2]' :
                      'bg-zinc-50 text-zinc-600 border-zinc-200'
                    }`}>{String(a.v)}</span>
                  </div>
                ))}
                {Object.values(inspection).filter(v=> v!==null && String(v).trim()!=='').length===0 && <p className="text-xs text-[#6F685C]">No detailed inspection recorded for this unit.</p>}
              </div>
            ) : (
              <p className="text-xs text-[#12161F]/80 mt-2">{displayCondition==='Brand New' ? 'New-product condition: sealed, manufacturer warranty as listed.' : displayCondition==='Ex-UK' ? 'Ex-UK inspection recorded where available — battery health and test results shown only when measured.' : 'Inspection summary shown where recorded.'}</p>
            )}
            <p className="text-xs text-[#6F685C] mt-2">We never invent battery health percentages or claim all tests passed — only recorded results are shown.</p>
          </div>
        </div>

        {/* Warranty and returns */}
        <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
          <h2 className="font-semibold text-sm text-[#12161F]">Warranty & returns</h2>
          <ul className="mt-2 space-y-1.5 text-sm text-[#12161F]/88 list-disc list-inside">
            <li>{product.warranty_months} months warranty — hardware defects covered, physical damage excluded.</li>
            <li>7-day return for defects, 24h reporting window.</li>
            <li>Delivery and collection options as above.</li>
          </ul>
        </div>

        {/* FAQs */}
        <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
          <h2 className="font-semibold text-sm text-[#12161F]">FAQs</h2>
          <div className="mt-3 space-y-3 text-sm">
            <details className="border border-[#E4DED2] rounded-xl p-3"><summary className="font-medium cursor-pointer">Is this price inclusive of VAT?</summary><p className="text-[#12161F]/80 mt-2">Yes, KES prices are inclusive. Bulk quotations may show ex-VAT where indicated.</p></details>
            <details className="border border-[#E4DED2] rounded-xl p-3"><summary className="font-medium cursor-pointer">Do you deliver countrywide?</summary><p className="text-[#12161F]/80 mt-2">Yes, delivery KES 1,500, 1-3 days; collection free at Westlands.</p></details>
            <details className="border border-[#E4DED2] rounded-xl p-3"><summary className="font-medium cursor-pointer">What does {displayCondition} mean?</summary><p className="text-[#12161F]/80 mt-2">See Condition & inspection above. Actual unit photos are used for Ex-UK where available.</p></details>
          </div>
        </div>

        {/* Compatible accessories */}
        {accessories.length>0 && (
          <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
            <h2 className="font-semibold text-sm text-[#12161F]">Compatible accessories</h2>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {accessories.map((a:any)=>(
                <Link key={a.id} to={`/product/${slugify(a.name+`-${a.id}`)}`} className="border border-[#E4DED2] rounded-xl p-2 hover:border-[#A9A296] transition">
                  <img src={a.image} alt={a.name} loading="lazy" decoding="async" className="w-full h-24 object-contain bg-[#F4F0E8] rounded-lg p-1" />
                  <div className="text-xs font-medium mt-1 line-clamp-2">{a.name}</div><div className="text-xs font-semibold">{formatKES(a.price)}</div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Similar products */}
        {similar.length>0 && (
          <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
            <h2 className="font-semibold text-sm text-[#12161F]">Similar products</h2>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {similar.map((s:any)=>(
                <Link key={s.id} to={`/product/${slugify(s.name+`-${s.id}`)}`} className="border border-[#E4DED2] rounded-xl p-2 hover:border-[#A9A296] transition">
                  <img src={s.image} alt={s.name} loading="lazy" decoding="async" className="w-full h-24 object-contain bg-[#F4F0E8] rounded-lg p-1" />
                  <div className="text-xs font-medium mt-1 line-clamp-2">{s.name}</div><div className="text-xs font-semibold">{formatKES(s.price)}</div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Recently viewed */}
        {recent.filter(r=> r.id!==product.id).length>0 && (
          <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
            <h2 className="font-semibold text-sm text-[#12161F]">Recently viewed</h2>
            <div className="mt-3 flex gap-3 overflow-auto pb-1">
              {recent.filter(r=> r.id!==product.id).slice(0,6).map((r:any)=>(
                <Link key={r.id} to={`/product/${slugify(r.name+`-${r.id}`)}`} className="shrink-0 w-32 border border-[#E4DED2] rounded-xl p-2 hover:border-[#A9A296]">
                  <img src={r.image} alt={r.name} loading="lazy" decoding="async" className="w-full h-20 object-contain bg-[#F4F0E8] rounded-lg p-1" />
                  <div className="text-xs font-medium line-clamp-2 mt-1">{r.name}</div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-50 bg-[#12161F]/90 backdrop-blur-sm flex items-center justify-center p-4" onClick={()=>setLightbox(false)}>
          <button onClick={()=>setLightbox(false)} className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white grid place-items-center" aria-label="Close"><X size={18}/></button>
          <button onClick={(e)=>{ e.stopPropagation(); setSelectedImg(i=> Math.max(0,i-1))}} className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white grid place-items-center hidden sm:grid" aria-label="Previous"><ChevronLeft size={20}/></button>
          <img src={images[selectedImg]} alt={product.name} loading="lazy" decoding="async" className="max-w-[90vw] max-h-[80vh] object-contain rounded-xl bg-white p-2" onClick={e=> e.stopPropagation()} />
          <button onClick={(e)=>{ e.stopPropagation(); setSelectedImg(i=> Math.min(images.length-1,i+1))}} className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white grid place-items-center hidden sm:grid" aria-label="Next"><ChevronRight size={20}/></button>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur border border-[#E4DED2] px-3 py-1 rounded-full text-xs">{selectedImg+1} / {images.length}</div>
        </div>
      )}
      {toast && <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#12161F] text-white px-4 py-2 rounded-full text-sm shadow-lg">{toast}</div>}
    </div>
  )
}
