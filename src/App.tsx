import { useEffect, useState, useMemo } from 'react'
import { BrowserRouter, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom'
import {
  Search, ShoppingCart, Heart, GitCompare, Menu, X, SlidersHorizontal,
  Star, ShieldCheck, Truck, Package, Award, Monitor, Smartphone,
  Wrench, Cpu, HardDrive, Laptop, Layers, Globe, Palette, Code2, Settings,
  MessageCircle, FileText, Eye, Plus, Minus, ChevronDown, ArrowRight,
  Check, Phone, Mail, MapPin, Facebook, Instagram, Twitter, Youtube,
  Music2, MessagesSquare,
  Box, Zap, Database, PenTool, Layout, Briefcase, Quote, ClipboardList,
  Info, Sparkles, ArrowUpRight, Trash2, Download, Send, AlertTriangle, BookOpen, CreditCard
} from 'lucide-react'
import supabase from './lib/supabase'
import AdminSystem from './modules/administration/AdminSystem'
import ProductDetailPage from './pages/ProductDetailPage'
import Glossary from './pages/Glossary'
import ComputerFinder from './pages/ComputerFinder'
import ComparisonEngine from './components/ComparisonEngine'
import UpgradeGuidance from './components/UpgradeGuidance'
import Checkout from './pages/Checkout'
import WebDesign from './pages/WebDesign'
import WebDesignRequest from './pages/WebDesignRequest'
import WebDesignSuccess from './pages/WebDesignSuccess'
import { STORE_CONTACT, STUDIO_CONTACT, contactFor, waLink } from './lib/contacts'
import { applySeo } from './lib/seo'
import { TAXONOMY, GROUP_NAMES, LEGACY_CATEGORY_SUB, groupOf, groupForSub, groupBySlug, subBySlug } from './data/taxonomy'

// Types
type Product = {
  id: number
  name: string
  brand: string
  category: string
  price: number
  original_price: number | null
  condition: string
  processor: string
  ram: string
  storage: string
  graphics: string
  availability: string
  stock: number
  is_featured: boolean
  image: string
  rating: number
  warranty_months: number
  description: string
}

type CartItem = Product & { qty: number }
type Project = { id:number; title:string; category:string; description:string; image:string; client:string; completed_at:string; tags:any }
type Article = { id:number; title:string; category:string; excerpt:string; content:string; image:string; read_time:string }

const BRANDS = ["HP","Dell","Lenovo","Asus","Acer","Apple","MSI","Canon","Epson","TP-Link","Samsung","Intel"]
const CONDITIONS = ["Brand New","Ex-UK","Refurbished"]
const PROCESSORS = ["Intel Core i3","Intel Core i5","Intel Core i7","Intel Core i9","AMD Ryzen 5","AMD Ryzen 7","AMD Ryzen 9","Apple M1","Apple M2"]
const RAMS = ["4GB","8GB","16GB","32GB","64GB"]
const STORAGES = ["256GB SSD","512GB SSD","1TB SSD","2TB SSD","1TB HDD + 256GB SSD"]
const GRAPHICS = ["Integrated","NVIDIA GTX 1650","NVIDIA RTX 3050","NVIDIA RTX 3060","NVIDIA RTX 4070","AMD Radeon","Apple Integrated"]
const AVAIL = ["In Stock","Limited Stock","Pre-Order","Out of Stock"]
const CATEGORIES = ["All", ...GROUP_NAMES]
const CATEGORY_ICONS: Record<string, typeof Monitor> = {
  'computers-systems': Monitor, 'pc-components': Cpu, 'storage-devices': HardDrive,
  'monitors-peripherals': Layers, 'cables-accessories': Box, 'networking': Globe,
  'printers-office': Package, 'software-mobile': Smartphone,
}

function formatKES(n:number){
  return new Intl.NumberFormat('en-KE',{ style:'currency', currency:'KES', maximumFractionDigits:0 }).format(n)
}
function slugify(s:string){ return s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') }

// Subcategories of a product. Uses the database array when present, otherwise
// maps the old flat category text through the legacy table.
function productSubs(p:Product):string[]{
  const list=(p as any).subcategories
  if(Array.isArray(list) && list.length) return list
  const legacy=LEGACY_CATEGORY_SUB[p.category]
  return legacy? [legacy] : []
}
function productInGroup(p:Product, group:string):boolean{
  if(p.category===group) return true
  return productSubs(p).some(s=> groupForSub(s)?.name===group)
}

function useLocal<T>(key:string, init:T){
  const [v,setV]=useState<T>(()=>{
    try{ const s=localStorage.getItem(key); return s? JSON.parse(s): init }catch{return init}
  })
  useEffect(()=>{ localStorage.setItem(key, JSON.stringify(v)) },[key,v])
  return [v,setV] as const
}

/** Set search and share tags for this page, then restore site defaults on leave. */
function useSeo(input: { title?: string; description?: string; path?: string }) {
  const { title, description, path } = input
  useEffect(() => applySeo({ title, description, path }), [title, description, path])
}

// --- HOME PAGE ---
function HomePage({initialCategory, initialSubs}:{initialCategory?:string; initialSubs?:string[]}={}){
  const seoGroup = initialCategory && initialCategory!=="All" ? groupOf(initialCategory) : undefined
  const seoSubSlug = initialSubs?.length && seoGroup ? seoGroup.subs.find(s=>s.name===initialSubs[0])?.slug : undefined
  const seoPath = seoSubSlug ? `/shop/${seoSubSlug}` : seoGroup ? `/shop/${seoGroup.slug}` : (typeof window!=='undefined' ? window.location.pathname : undefined)
  const seoName = initialSubs?.length ? initialSubs.join(', ') : initialCategory && initialCategory!=="All" ? initialCategory : null
  useSeo(seoName ? {
    title: `${seoName} for sale in Kenya — prices, specs & warranty`,
    description: `Buy ${seoName} in Kenya from SCORPTEC (an association of C. Levi Company). Checked stock, live KES prices, warranty, Paystack payment and countrywide delivery from Westlands, Nairobi.`,
    path: seoPath,
  } : { path: seoPath })
  const [products,setProducts]=useState<Product[]>([])
  const [loading,setLoading]=useState(true)
  const availableBrands = useMemo(()=>{ const s=new Set(products.map((p:any)=>p.brand).filter(Boolean)); return s.size? [...Array.from(s)].sort() as string[] : BRANDS },[products])
  const groupCounts = useMemo(()=>{ const m:Record<string,number>={}; for(const g of TAXONOMY) m[g.name]=products.filter(p=>productInGroup(p,g.name)).length; return m },[products])
  const subCounts = useMemo(()=>{ const m:Record<string,number>={}; for(const g of TAXONOMY) for(const s of g.subs) m[s.name]=products.filter(p=>productSubs(p).includes(s.name)).length; return m },[products])
  const [fetchError,setFetchError]=useState<string|null>(null)
  const [search,setSearch]=useState("")
  const [selectedCat,setSelectedCat]=useState(initialCategory || "All")
  const [selectedSubs,setSelectedSubs]=useState<string[]>(initialSubs || [])
  const [sortBy,setSortBy]=useState("featured")
  const [catalogueMode,setCatalogueMode]=useState<'featured'|'all'>('featured')
  const [page,setPage]=useState(1)
  const pageSize = 20
  const [showFilters,setShowFilters]=useState(false)
  const [showCart,setShowCart]=useState(false)
  const [showWishlist,setShowWishlist]=useState(false)
  const [showCompare,setShowCompare]=useState(false)
  const [showQuote,setShowQuote]=useState(false)
  const [showTracking,setShowTracking]=useState(false)
  const [showFinder,setShowFinder]=useState(false)
  const [showEducation,setShowEducation]=useState(false)
  const [showEnquiry,setShowEnquiry]=useState<null|"web"|"portfolio"|"it">(null)
  const [enquiryService,setEnquiryService]=useState<string|null>(null)
  const openEnquiry=(type:"web"|"portfolio"|"it", service?:string)=>{ setEnquiryService(service||null); setShowEnquiry(type) }
  const [selectedProduct,setSelectedProduct]=useState<Product|null>(null)
  const [priceMin,setPriceMin]=useState(0)
  const [priceMax,setPriceMax]=useState(500000)
  const [fBrands,setFBrands]=useState<string[]>([])
  const [fCond,setFCond]=useState<string[]>([])
  const [fProc,setFProc]=useState<string[]>([])
  const [fRam,setFRam]=useState<string[]>([])
  const [fStor,setFStor]=useState<string[]>([])
  const [fGfx,setFGfx]=useState<string[]>([])
  const [fAvail,setFAvail]=useState<string[]>([])
  const [viewMode,setViewMode]=useState<'grid'|'list'>('grid')
  const [cart,setCart]=useLocal<CartItem[]>("scorptec_cart",[])
  const [wishlist,setWishlist]=useLocal<number[]>("scorptec_wish",[])
  const [compare,setCompare]=useLocal<number[]>("scorptec_compare",[])
  const [quoteItems,setQuoteItems]=useLocal<number[]>("scorptec_quote",[])
  const [projects,setProjects]=useState<Project[]>([])
  const [articles,setArticles]=useState<Article[]>([])
  const [collections,setCollections]=useState<any[]>([])
  const [collectionMap,setCollectionMap]=useState<Record<number, any[]>>({})
  const [trackingCode,setTrackingCode]=useState("")
  const [trackingResult,setTrackingResult]=useState<any>(null)
  const [trackingLoading,setTrackingLoading]=useState(false)
  const [finderStep,setFinderStep]=useState(0)
  const [finderAnswers,setFinderAnswers]=useState<any>({})
  const [toast,setToast]=useState<string|null>(null)
  const [mobileMenu,setMobileMenu]=useState(false)
  const [scrolled,setScrolled]=useState(false)
  const [showSuggestions,setShowSuggestions]=useState(false)
  const [suggestionIdx,setSuggestionIdx]=useState(-1)
  const [activeNav,setActiveNav]=useState('Shop')
  const [searchLoading,setSearchLoading]=useState(false)

  const showToast=(m:string)=>{ setToast(m); setTimeout(()=>setToast(null),2500) }

  const fetchProducts=async()=>{
    setLoading(true); setFetchError(null)
    // The catalogue read is one server request. A slow first start or a
    // dropped connection used to leave the shop empty with no way back, so
    // wait longer than the old 8 seconds and retry twice before giving up.
    // A 499 means the client closed the request early, so a retry works.
    let lastErr:any = null
    for(let attempt=0; attempt<3; attempt++){
      const controller = new AbortController()
      const timeout = setTimeout(()=> controller.abort(), 20000)
      try{
        const r=await fetch('/api/products?limit=100', { signal: controller.signal })
        clearTimeout(timeout)
        if(!r.ok) throw new Error(`Catalogue load failed (status ${r.status})`)
        const d=await r.json()
        const list = Array.isArray(d) ? d : (d.data || [])
        if(!Array.isArray(list)) throw new Error('Invalid catalogue response')
        setProducts(list); setFetchError(null); setLoading(false); return
      }catch(e:any){
        lastErr=e
        clearTimeout(timeout)
        if(attempt<2) await new Promise(res=>setTimeout(res, 800*(attempt+1)))
      }
    }
    console.error(lastErr)
    if(lastErr?.name==='AbortError') setFetchError('The catalogue took too long to load. Tap retry to try again.')
    else if(lastErr?.message) setFetchError(lastErr.message)
    else setFetchError('Failed to load catalogue')
    setLoading(false)
  }
  useEffect(()=>{ fetchProducts()
    fetch('/api/projects').then(r=>r.json()).then(d=>Array.isArray(d)&&setProjects(d)).catch(()=>{})
    fetch('/api/education').then(r=>r.json()).then(d=>Array.isArray(d)&&setArticles(d)).catch(()=>{})
    fetch('/api/collections?active=true').then(r=>r.json()).then(async d=>{ if(Array.isArray(d)){ setCollections(d); const map:Record<number,any[]> = {}; for(const c of d){ try{ const r2=await fetch(`/api/collection_products?collection_id=${c.id}`); const j=await r2.json(); const prods = Array.isArray(j) ? j.map((x:any)=> x.products).filter(Boolean) : []; if(prods.length>0) map[c.id]=prods; }catch{} } setCollectionMap(map) } }).catch(()=>{})
  },[])
  useEffect(()=>{
    const onScroll=()=> setScrolled(window.scrollY>8)
    onScroll()
    window.addEventListener('scroll', onScroll, {passive:true})
    return ()=> window.removeEventListener('scroll', onScroll)
  },[])
  const suggestions = useMemo(()=>{
    if(!search.trim() || search.trim().length<2) return []
    const s=search.toLowerCase()
    // PostgreSQL full-text style: search across name, brand, sku, category, processor, ram, storage, graphics
    return products.filter(p=>
      p.name.toLowerCase().includes(s) ||
      p.brand.toLowerCase().includes(s) ||
      (p as any).sku?.toLowerCase().includes(s) ||
      p.category.toLowerCase().includes(s) ||
      p.processor.toLowerCase().includes(s) ||
      p.ram.toLowerCase().includes(s) ||
      p.storage.toLowerCase().includes(s) ||
      p.graphics.toLowerCase().includes(s) ||
      `${p.processor} ${p.ram} ${p.storage}`.toLowerCase().includes(s)
    ).slice(0,6)
  },[search, products])

  const filtered = useMemo(()=>{
    let out=[...products]
    if(search) {
      const s=search.toLowerCase()
      out=out.filter(p=> p.name.toLowerCase().includes(s) || p.brand.toLowerCase().includes(s) || (p as any).sku?.toLowerCase().includes(s) || p.category.toLowerCase().includes(s) || p.processor.toLowerCase().includes(s) || p.ram.toLowerCase().includes(s) || p.storage.toLowerCase().includes(s) || p.graphics.toLowerCase().includes(s) || p.condition.toLowerCase().includes(s))
    }
    if(selectedCat!=="All") out=out.filter(p=>productInGroup(p, selectedCat))
    if(selectedSubs.length) out=out.filter(p=>{ const subs=productSubs(p); return selectedSubs.some(s=>subs.includes(s)) })
    if(fBrands.length) out=out.filter(p=>fBrands.includes(p.brand))
    if(fCond.length) out=out.filter(p=>fCond.includes(p.condition))
    if(fProc.length) out=out.filter(p=>fProc.includes(p.processor))
    if(fRam.length) out=out.filter(p=>fRam.includes(p.ram))
    if(fStor.length) out=out.filter(p=>fStor.includes(p.storage))
    if(fGfx.length) out=out.filter(p=>fGfx.includes(p.graphics))
    if(fAvail.length) out=out.filter(p=>fAvail.includes(p.availability))
    out=out.filter(p=> p.price>=priceMin && p.price<=priceMax)
    // Condition mapping: Brand New includes New, Ex-UK includes Ex-UK and Ex-Display
    if(fCond.length){
      out=out.filter(p=>{
        const c = p.condition
        return fCond.some(f=>{
          if(f==="Brand New") return c==="New" || c==="Brand New"
          if(f==="Ex-UK") return c==="Ex-UK" || c==="Ex-Display"
          return c===f
        })
      })
    }
    if(sortBy==="price-asc") out.sort((a,b)=>a.price-b.price)
    else if(sortBy==="price-desc") out.sort((a,b)=>b.price-a.price)
    else if(sortBy==="newest") out.sort((a,b)=> (b as any).id - (a as any).id)
    else if(sortBy==="featured") out.sort((a,b)=> (b.is_featured?1:0)-(a.is_featured?1:0) || (b as any).id - (a as any).id)
    else out.sort((a,b)=> (b.is_featured?1:0)-(a.is_featured?1:0) || b.rating-a.rating)
    return out
  },[products,search,selectedCat,selectedSubs,fBrands,fCond,fProc,fRam,fStor,fGfx,fAvail,priceMin,priceMax,sortBy])

  const featured = useMemo(()=> products.filter(p=>p.is_featured).slice(0,8),[products])
  const displayProducts = useMemo(()=>{
    // Graceful fallback: if featured mode but no featured, show all
    if(catalogueMode==='featured'){
      const feats = filtered.filter(p=>p.is_featured)
      return feats.length>0 ? feats : filtered
    }
    return filtered
  },[filtered, catalogueMode])
  const paginatedProducts = useMemo(()=> displayProducts.slice(0, page*pageSize), [displayProducts, page])
  useEffect(()=>{ setPage(1) }, [search,selectedCat,selectedSubs,fBrands,fCond,fProc,fRam,fStor,fGfx,fAvail,priceMin,priceMax,sortBy,catalogueMode])

  // Filter behaviour: URL query params, back/forward, persistent
  useEffect(()=>{
    const params = new URLSearchParams(window.location.search)
    const q = params.get('q'); if(q) setSearch(q)
    const cat = params.get('cat'); if(cat && CATEGORIES.includes(cat)) setSelectedCat(cat)
    const subP = params.get('sub'); if(subP) setSelectedSubs(subP.split(',').filter(Boolean))
    const brands = params.get('brands'); if(brands) setFBrands(brands.split(',').filter(Boolean))
    const cond = params.get('cond'); if(cond) setFCond(cond.split(',').filter(Boolean))
    const proc = params.get('proc'); if(proc) setFProc(proc.split(',').filter(Boolean))
    const ram = params.get('ram'); if(ram) setFRam(ram.split(',').filter(Boolean))
    const stor = params.get('stor'); if(stor) setFStor(stor.split(',').filter(Boolean))
    const gfx = params.get('gfx'); if(gfx) setFGfx(gfx.split(',').filter(Boolean))
    const av = params.get('av'); if(av) setFAvail(av.split(',').filter(Boolean))
    const min = params.get('min'); if(min) setPriceMin(Number(min))
    const max = params.get('max'); if(max) setPriceMax(Number(max))
    const sort = params.get('sort'); if(sort) setSortBy(sort)
    const mode = params.get('mode'); if(mode==='all'||mode==='featured') setCatalogueMode(mode as any)
  },[])
  useEffect(()=>{
    const params = new URLSearchParams()
    if(search) params.set('q', search)
    if(selectedCat!=="All") params.set('cat', selectedCat)
    if(selectedSubs.length) params.set('sub', selectedSubs.join(','))
    if(fBrands.length) params.set('brands', fBrands.join(','))
    if(fCond.length) params.set('cond', fCond.join(','))
    if(fProc.length) params.set('proc', fProc.join(','))
    if(fRam.length) params.set('ram', fRam.join(','))
    if(fStor.length) params.set('stor', fStor.join(','))
    if(fGfx.length) params.set('gfx', fGfx.join(','))
    if(fAvail.length) params.set('av', fAvail.join(','))
    if(priceMin) params.set('min', String(priceMin))
    if(priceMax!==500000) params.set('max', String(priceMax))
    if(sortBy!=="featured") params.set('sort', sortBy)
    if(catalogueMode!=="featured") params.set('mode', catalogueMode)
    const qs = params.toString()
    const url = qs ? `?${qs}` : window.location.pathname
    window.history.replaceState(null, '', url)
  },[search,selectedCat,selectedSubs,fBrands,fCond,fProc,fRam,fStor,fGfx,fAvail,priceMin,priceMax,sortBy,catalogueMode])

  const toggleArray=(arr:string[], set:(v:string[])=>void, val:string)=>{
    set(arr.includes(val)? arr.filter(x=>x!==val) : [...arr,val])
  }
  const addToCart=(p:Product)=>{
    setCart(prev=>{
      const ex=prev.find(x=>x.id===p.id)
      if(ex) return prev.map(x=>x.id===p.id?{...x,qty:x.qty+1}:x)
      return [...prev,{...p,qty:1}]
    })
    showToast(`${p.name} added to cart`)
  }
  const toggleWish=(id:number)=>{
    setWishlist(prev=> prev.includes(id)? prev.filter(x=>x!==id) : [...prev,id])
  }
  const toggleCompare=(id:number)=>{
    setCompare(prev=>{
      if(prev.includes(id)) return prev.filter(x=>x!==id)
      if(prev.length>=3){ showToast("Compare limit 3 products"); return prev }
      return [...prev,id]
    })
  }
  const toggleQuote=(id:number)=>{
    setQuoteItems(prev=> prev.includes(id)? prev.filter(x=>x!==id) : [...prev,id])
    showToast(quoteItems.includes(id)?"Removed from quotation":"Added to quotation")
  }
  const cartTotal = cart.reduce((s,i)=>s+i.price*i.qty,0)
  const cartCount = cart.reduce((s,i)=>s+i.qty,0)

  const whatsappEnquiry=(p:Product)=>{
    const text=encodeURIComponent(`Hello SCORPTEC, I'm interested in *${p.name}* (${p.brand}) - ${formatKES(p.price)}. Is it available? Condition: ${p.condition}, Stock: ${p.stock}.`)
    window.open(`https://wa.me/${STORE_CONTACT.whatsapp}?text=${text}`,'_blank')
  }
  const whatsappQuote=()=>{
    const items = products.filter(p=>quoteItems.includes(p.id))
    const text=encodeURIComponent(`Hello SCORPTEC Bulk Team,%0ARequesting quotation for:%0A${items.map(i=>`• ${i.name} (${i.brand}) - ${formatKES(i.price)}`).join('%0A')}%0APlease share best bulk price & delivery.`)
    window.open(`https://wa.me/${STORE_CONTACT.whatsapp}?text=${text}`,'_blank')
  }

  const generateQuotePDF=()=>{
    const items = products.filter(p=>quoteItems.includes(p.id))
    if(!items.length){ showToast("Add products to quotation first"); return }
    const total = items.reduce((s,i)=>s+i.price,0)
    const html=`<html><head><title>SCORPTEC Quotation</title><style>body{font-family:Arial;padding:40px;color:#12161F}h1{color:#12161F;border-bottom:3px solid #12161F}table{width:100%;border-collapse:collapse;margin-top:20px}th{background:#12161F;color:#fff;padding:10px;text-align:left}td{padding:10px;border-bottom:1px solid #e5e7eb}.total{font-weight:bold;font-size:18px;text-align:right;margin-top:20px}.footer{margin-top:40px;font-size:12px;color:#64748b;border-top:1px solid #e5e7eb;padding-top:20px}</style></head><body><h1>SCORPTEC • Quotation</h1><p><strong>Date:</strong> ${new Date().toLocaleDateString()}<br/><strong>Valid Until:</strong> ${new Date(Date.now()+7*86400000).toLocaleDateString()}<br/><strong>Currency:</strong> KES • Payment: Paystack / Bank Transfer • Delivery: Countrywide</p><table><tr><th>#</th><th>Product</th><th>Brand</th><th>Condition</th><th>Price (KES)</th></tr>${items.map((it,i)=>`<tr><td>${i+1}</td><td>${it.name}</td><td>${it.brand}</td><td>${it.condition}</td><td>${formatKES(it.price)}</td></tr>`).join('')}<tr><td colspan=4 style='text-align:right;font-weight:bold;padding:12px'>EST. TOTAL</td><td style='font-weight:bold;color:#12161F'>${formatKES(total)}</td></tr></table><p style='margin-top:20px'>* Prices include warranty as listed. Bulk discounts available on request.<br/>Contact: ${STORE_CONTACT.email} • ${STORE_CONTACT.whatsappDisplay} • Westlands, Nairobi</p><div class=footer>Generated by SCORPTEC Marketplace • www.scorptec.shop • This is a system-generated quotation.</div><script>window.print()</script></body></html>`
    const w=window.open('','_blank')
    if(w){ w.document.write(html); w.document.close() }
  }

  const finderRecommendations = useMemo(()=>{
    if(finderStep<3) return []
    let rec=[...products]
    const budget = finderAnswers.budget
    if(budget==="under80k") rec=rec.filter(p=>p.price<80000)
    if(budget==="80-150k") rec=rec.filter(p=>p.price>=80000 && p.price<=150000)
    if(budget==="150k+") rec=rec.filter(p=>p.price>150000)
    const use=finderAnswers.usage
    if(use==="gaming") rec=rec.filter(p=>p.graphics.includes("RTX") || p.graphics.includes("GTX"))
    if(use==="business") rec=rec.filter(p=>p.ram==="16GB"||p.ram==="32GB")
    if(use==="student") rec=rec.sort((a,b)=>a.price-b.price)
    return rec.slice(0,3)
  },[finderStep,finderAnswers,products])

  const handleCheckout=async (form:any)=>{
    const payload={
      customer_name:form.name,
      customer_email:form.email,
      customer_phone:form.phone,
      items: cart,
      total: cartTotal + (form.delivery==="delivery"?1500:0),
      delivery_method: form.delivery,
      address: form.address,
      payment_method: form.payment,
      payment_status: form.payment==="paystack"?"Paid":"Pending",
      status:"Processing"
    }
    const res=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
    if(res.ok){
      const order=await res.json()
      showToast(`Order placed! Tracking: ${order.tracking_code}`)
      setCart([])
      setShowCart(false)
    } else showToast("Failed to place order")
  }

  const doTracking=async()=>{
    if(!trackingCode.trim()) return
    setTrackingLoading(true)
    const r=await fetch(`/api/orders?tracking_code=${encodeURIComponent(trackingCode.trim())}`)
    const d=await r.json()
    setTrackingResult(d?.[0] || null)
    setTrackingLoading(false)
    if(!d?.[0]) showToast("Tracking code not found")
  }

  const submitEnquiry=async(data:any)=>{
    const message = enquiryService ? `Service: ${enquiryService}\n\n${data.message||''}` : data.message
    await fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data, message, type: showEnquiry, created_at:new Date().toISOString()})})
    showToast("Request sent! We will contact you within 2 hours.")
    setShowEnquiry(null)
    setEnquiryService(null)
  }

  return (
    <div className="min-h-screen bg-[#F7F5F1]">
      {/* TOAST */}
      {toast && <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[999] bg-[#12161F] text-white px-6 py-3 rounded-full shadow-xl text-sm font-medium flex items-center gap-2"><Check size={16} className="text-emerald-300"/>{toast}</div>}

      {/* 1. COMPACT NAV HEADER */}
      <header className={`sticky top-0 z-40 border-b transition-all ${scrolled ? 'bg-white shadow-sm border-[#E4DED2]' : 'bg-white border-[#E4DED2]'}`}>
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-[64px] lg:h-[72px] flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0" onClick={()=>setActiveNav('Shop')}>
            <img src="/scorptec-logo.png" alt="SCORPTEC" className="h-7 lg:h-8 w-auto object-contain brightness-0" />
            <span className="hidden sm:block font-black tracking-[0.16em] text-[13px] text-[#12161F]">SCORPTEC</span>
          </Link>
          <nav className="hidden lg:flex items-center gap-1 ml-8" aria-label="Primary">
            {[
              {label:'Shop', href:'#marketplace'},
              {label:'Web Design', href:'#webdesign'},
              {label:'Portfolio Design', href:'#portfolio'},
              {label:'IT Services', href:'#itservices'},
              {label:'Our Work', href:'#ourwork'},
            ].map(item=>(
              <a key={item.label} href={item.href} onClick={()=>setActiveNav(item.label)} className={`relative px-3.5 py-2 text-[13px] font-medium transition ${activeNav===item.label ? 'text-[#1C2536]' : 'text-[#12161F]/88 hover:text-[#12161F]'}`}>
                {item.label}
                {activeNav===item.label && <span className="absolute left-3 right-3 -bottom-1 h-0.5 bg-[#1C2536] rounded-full" />}
              </a>
            ))}
          </nav>
          <div className="flex-1" />
          <div className="flex items-center gap-1">
            <a href="tel:+254721113717" aria-label="Support" className="hidden sm:grid place-items-center w-9 h-9 rounded-full border border-[#E4DED2] text-[#12161F] hover:border-[#A9A296] hover:bg-[#F4F0E8] transition">
              <Phone size={16} />
            </a>
            <button onClick={()=>setShowWishlist(true)} aria-label="Wishlist" className="relative hidden sm:grid place-items-center w-9 h-9 rounded-full border border-[#E4DED2] text-[#12161F] hover:border-[#A9A296] hover:bg-[#F4F0E8] transition">
              <Heart size={16} className={wishlist.length?"fill-[#1C2536] text-[#1C2536]":""} />
              {wishlist.length>0 && <span className="absolute -top-1 -right-1 bg-[#1C2536] text-white text-[10px] min-w-[18px] h-[18px] rounded-full grid place-items-center px-1 font-bold">{wishlist.length}</span>}
            </button>
            <button onClick={()=>setShowCompare(true)} aria-label="Compare" className="relative hidden sm:grid place-items-center w-9 h-9 rounded-full border border-[#E4DED2] text-[#12161F] hover:border-[#A9A296] hover:bg-[#F4F0E8] transition">
              <GitCompare size={16} />
              {compare.length>0 && <span className="absolute -top-1 -right-1 bg-[#12161F] text-white text-[10px] min-w-[18px] h-[18px] rounded-full grid place-items-center px-1 font-bold">{compare.length}</span>}
            </button>
            <button onClick={()=>setShowCart(true)} aria-label="Shopping bag" className="relative flex items-center gap-2 bg-[#F8920E] hover:bg-[#E07F05] text-[#12161F] px-3.5 lg:px-4 py-2 lg:py-2.5 rounded-full text-xs font-semibold transition shadow-sm">
              <ShoppingCart size={16} />
              <span className="hidden sm:inline">Bag</span>
              {cartCount>0 && <span className="bg-white text-[#1C2536] text-[11px] min-w-[20px] h-5 rounded-full grid place-items-center px-1.5 font-bold">{cartCount}</span>}
            </button>
            <button onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Menu" className="lg:hidden grid place-items-center w-9 h-9 rounded-full border border-[#E4DED2] text-[#12161F] hover:bg-[#F4F0E8] transition"><Menu size={18}/></button>
          </div>
        </div>
        {mobileMenu && (
          <div className="lg:hidden border-t border-[#E4DED2] bg-white px-4 py-3 space-y-1 shadow-sm">
            {[
              {label:'Shop', href:'#marketplace'},
              {label:'Web Design', href:'#webdesign'},
              {label:'Portfolio Design', href:'#portfolio'},
              {label:'IT Services', href:'#itservices'},
              {label:'Our Work', href:'#ourwork'},
            ].map(item=>(
              <a key={item.label} onClick={()=>{setActiveNav(item.label); setMobileMenu(false)}} href={item.href} className={`block py-2.5 px-3 rounded-xl text-sm font-medium ${activeNav===item.label ? 'bg-[#F4F0E8] text-[#1C2536]' : 'text-[#12161F]/80 hover:bg-[#F4F0E8]'}`}>{item.label}</a>
            ))}
            <div className="flex gap-2 pt-2">
              <a href="tel:+254721113717" className="flex-1 inline-flex items-center justify-center gap-2 border border-[#E4DED2] bg-white rounded-full py-2.5 text-xs font-semibold text-[#12161F]"><Phone size={14}/> Support</a>
              <button onClick={()=>{setShowCart(true);setMobileMenu(false)}} className="flex-1 bg-[#1C2536] text-white rounded-full py-2.5 text-xs font-semibold">Bag ({cartCount})</button>
            </div>
          </div>
        )}
      </header>

      {/* HERO — primary value proposition */}
      <section className="relative isolate overflow-hidden border-b border-[#E4DED2] bg-[#12161F] min-h-[420px] sm:min-h-[460px] lg:min-h-[520px]">
        <HeroSlideshow />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0B1220]/88 via-[#0B1220]/62 to-[#0B1220]/15" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[#0B1220]/35" />
        <div className="relative max-w-[1440px] mx-auto px-4 lg:px-6 py-12 sm:py-16 lg:py-24">
          <h1 className="max-w-[720px] text-[30px] leading-[1.05] sm:text-[40px] lg:text-[46px] font-black tracking-[-0.03em] text-white">
            Want to build it &amp; grow strong?<br />
            <span className="text-[#4ADE80]">Get the device for it!</span>
          </h1>
          <p className="mt-4 max-w-[520px] text-[15px] leading-relaxed text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
            Laptops, desktops, components and repair work — checked by technicians, priced in KES and in stock today. Compare the specs before you spend.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button onClick={()=>document.getElementById('marketplace')?.scrollIntoView({behavior:'smooth'})} className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#12161F] transition hover:bg-[#F4F0E8]">Shop the catalogue <ArrowRight size={16}/></button>
            <a href="tel:+254721113717" className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:border-white/60 hover:bg-white/10"><Phone size={15} className="text-[#F8920E]"/> Talk to a technician</a>
          </div>
          <dl className="mt-9 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-5 max-w-[580px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">
            {[{v:'5,200+',k:'Devices supplied'},{v:'4.8/5',k:'Customer rating'},{v:'90-day',k:'Repair warranty'},{v:'1-3 days',k:'Countrywide delivery'}].map(s=>(
              <div key={s.k}>
                <dt className="text-lg font-black leading-none text-white">{s.v}</dt>
                <dd className="mt-1.5 label-mono text-[10px] text-white/72">{s.k}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 2. DEDICATED MARKETPLACE SEARCH */}
      <section className="bg-white border-b border-[#E4DED2]">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-4 lg:py-5">
          <div className="relative flex flex-col lg:flex-row gap-3 items-stretch">
            <div className="flex-1 relative flex items-stretch bg-[#F4F0E8] rounded-full p-1.5 border border-[#E4DED2] focus-within:bg-white focus-within:border-[#1C2536] focus-within:shadow-sm transition">
              <div className="hidden sm:flex items-center gap-2 pl-4 pr-3 text-[#12161F]/80">
                <Search size={16} className="text-[#6F685C]" />
              </div>
              <input
                value={search}
                onChange={e=>{ setSearch(e.target.value); setShowSuggestions(true); setSuggestionIdx(-1); if(e.target.value.trim().length>=2) setSearchLoading(true); setTimeout(()=>setSearchLoading(false), 320) }}
                onFocus={()=> setShowSuggestions(true)}
                onBlur={()=> setTimeout(()=> setShowSuggestions(false), 180)}
                onKeyDown={e=>{
                  if(!showSuggestions || suggestions.length===0) return;
                  if(e.key==='ArrowDown'){ e.preventDefault(); setSuggestionIdx(i=> Math.min(i+1, suggestions.length-1)) }
                  else if(e.key==='ArrowUp'){ e.preventDefault(); setSuggestionIdx(i=> Math.max(i-1, -1)) }
                  else if(e.key==='Enter'){ if(suggestionIdx>=0){ e.preventDefault(); const sel=suggestions[suggestionIdx]; setSearch(sel.name); setShowSuggestions(false); document.getElementById('marketplace')?.scrollIntoView({behavior:'smooth'}) } else { setShowSuggestions(false); document.getElementById('marketplace')?.scrollIntoView({behavior:'smooth'}) } }
                  else if(e.key==='Escape'){ setShowSuggestions(false); setSuggestionIdx(-1) }
                }}
                placeholder="Search laptops, desktops, printers, RAM, SSDs..."
                aria-label="Search marketplace"
                className="flex-1 bg-transparent px-2 sm:px-3 py-2.5 text-sm outline-none placeholder:text-[#6F685C] text-[#12161F]"
              />
              <button onClick={()=>{ setShowSuggestions(false); document.getElementById('marketplace')?.scrollIntoView({behavior:'smooth'})}} className="bg-[#F8920E] hover:bg-[#E07F05] text-[#12161F] px-6 lg:px-7 rounded-full text-sm font-semibold flex items-center gap-2 transition shadow-sm shrink-0">Search <Search size={14}/></button>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link to="/computer-finder" className="hidden lg:inline-flex items-center justify-center gap-2 bg-[#1C2536] text-white px-4 py-3 rounded-full text-xs font-semibold hover:bg-[#0B1220] transition"><Laptop size={14}/> Computer Finder</Link>
              <button onClick={()=>setShowFinder(true)} className="hidden lg:inline-flex items-center justify-center gap-2 bg-white border border-[#E4DED2] text-[#12161F] px-4 py-3 rounded-full text-xs font-semibold hover:border-[#A9A296] hover:bg-[#F4F0E8] transition">Quick Finder</button>
              <Link to="/components/glossary" className="hidden lg:inline-flex items-center justify-center gap-2 bg-white border border-[#E4DED2] text-[#12161F] px-4 py-3 rounded-full text-xs font-semibold hover:border-[#A9A296] hover:bg-[#F4F0E8] transition"><BookOpen size={14} className="text-[#1C2536]"/> Glossary</Link>
              <button onClick={()=>setShowEducation(true)} className="hidden lg:inline-flex items-center justify-center gap-2 bg-white border border-[#E4DED2] text-[#12161F] px-4 py-3 rounded-full text-xs font-semibold hover:border-[#A9A296] hover:bg-[#F4F0E8] transition"><Info size={14}/> Learn</button>
              <button onClick={whatsappQuote} className="hidden md:inline-flex items-center gap-2 bg-white border border-[#E4DED2] text-[#12161F] px-4 py-3 rounded-full text-xs font-semibold hover:border-[#A9A296] hover:bg-[#F4F0E8] transition"><MessageCircle size={14} className="text-[#1C2536]"/> WhatsApp Quote</button>
            </div>
            {/* Suggestion panel */}
            {showSuggestions && search.trim().length>=1 && (
              <div className="absolute left-0 right-0 lg:right-[320px] top-[56px] z-30 bg-white rounded-2xl border border-[#E4DED2] shadow-lg overflow-hidden">
                <div className="max-h-[380px] overflow-auto">
                  {searchLoading ? (
                    <div className="p-4 flex items-center gap-3 text-sm text-[#12161F]/80"><div className="w-4 h-4 border-2 border-[#E4DED2] border-t-[#1C2536] rounded-full animate-spin"/> Searching catalogue...</div>
                  ) : suggestions.length>0 ? (
                    <ul role="listbox" className="divide-y divide-[#E4DED2]/60">
                      {suggestions.map((s, idx)=>(
                        <li key={s.id} role="option" aria-selected={idx===suggestionIdx} onMouseDown={e=>{ e.preventDefault(); setSearch(s.name); setShowSuggestions(false); document.getElementById('marketplace')?.scrollIntoView({behavior:'smooth'})}} className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition ${idx===suggestionIdx ? 'bg-[#F4F0E8]' : 'hover:bg-[#F4F0E8]/70'}`}>
                          <img src={s.image} alt="" loading="lazy" decoding="async" className="w-10 h-10 rounded-lg object-cover bg-[#F4F0E8] border border-[#E4DED2] shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-[#12161F] truncate">{s.name}</div>
                            <div className="text-xs text-[#6F685C] truncate">{s.brand} • {s.category} • {s.processor} • {s.ram} • {s.storage}</div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-sm font-semibold text-[#12161F]">{formatKES(s.price)}</div>
                            <div className="text-xs text-[#6F685C]">{s.category}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="p-8 text-center">
                      <Search size={20} className="mx-auto text-[#6F685C]"/>
                      <div className="text-sm font-medium text-[#12161F] mt-2">No results for “{search}”</div>
                      <div className="text-xs text-[#6F685C] mt-1">Try HP EliteBook 840 G8, Core i7 16GB RAM, Dell Latitude 5420, 1TB SSD, Ex-UK laptop</div>
                    </div>
                  )}
                </div>
                <div className="border-t border-[#E4DED2] bg-[#F4F0E8] px-3 py-2 flex items-center justify-between text-xs text-[#12161F]/80">
                  <span>{suggestions.length>0 ? `${suggestions.length} matches in complete catalogue` : 'Complete catalogue search — brands, models, SKUs, specs'}</span>
                  <span className="hidden sm:inline">↑↓ navigate • Enter select • Esc close</span>
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
            <span className="font-medium text-[#12161F]">Popular:</span>
            {["HP EliteBook 840 G8","Core i7 16GB RAM","Dell Latitude 5420","1TB SSD","Ex-UK laptop","RTX 4070"].map(t=>(
              <button key={t} onClick={()=>{ setSearch(t); setShowSuggestions(true) }} className="px-3 py-1.5 rounded-full bg-[#F4F0E8] border border-[#E4DED2] text-[#12161F]/80 hover:border-[#A9A296] hover:text-[#12161F] hover:bg-white transition text-xs">{t}</button>
            ))}
            <span className="ml-auto hidden lg:flex items-center gap-3 text-xs text-[#12161F]/80">
              <span className="flex items-center gap-1.5"><Truck size={12} className="text-[#1C2536]"/> Countrywide delivery</span>
              <span className="flex items-center gap-1.5"><ShieldCheck size={12} className="text-[#1C2536]"/> Warranty included</span>
              <span className="flex items-center gap-1.5"><Award size={12} className="text-[#1C2536]"/> Pay with Paystack (KES)</span>
            </span>
          </div>
        </div>
      </section>

      {/* 3. PRODUCT CATEGORY NAVIGATION — DB-driven, 7 categories */}
      <nav className="bg-white border-b border-[#E4DED2] relative z-30">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6">
          <div className="flex items-center gap-1.5 overflow-x-auto lg:flex-wrap lg:overflow-visible scrollbar-none py-2.5 -mx-1 px-1">
            {[{label:'All', icon: Layers}, ...TAXONOMY.map(g=>({label:g.name, icon: CATEGORY_ICONS[g.slug] || Layers}))].map(cat=>{
              const ActiveIcon = cat.icon;
              const active = selectedCat===cat.label;
              const count = cat.label==='All' ? products.length : groupCounts[cat.label] || 0;
              return (
                <button key={cat.label} onClick={()=>{ setSelectedCat(cat.label); setSelectedSubs([]); document.getElementById('marketplace')?.scrollIntoView({behavior:'smooth'}) }} className={`whitespace-nowrap inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border transition shrink-0 ${active ? 'bg-[#1C2536] text-white border-[#1C2536] shadow-sm' : 'bg-white text-[#12161F]/80 border-[#E4DED2] hover:border-[#A9A296] hover:bg-[#F4F0E8] hover:text-[#12161F]'}`}>
                  <ActiveIcon size={13} className={active? 'text-white' : 'text-[#6F685C]'} /> {cat.label}
                  <span className={`ml-0.5 tabular-nums ${active? 'text-white/82' : 'text-[#6F685C]'}`}>{count}</span>
                </button>
              )
            })}
          </div>
          {groupOf(selectedCat) && (
            <div className="flex items-center gap-1.5 overflow-x-auto lg:flex-wrap lg:overflow-visible scrollbar-none pb-2.5 -mx-1 px-1 border-t border-[#E4DED2]/60 pt-2">
              <button onClick={()=>setSelectedSubs([])} aria-pressed={selectedSubs.length===0} className={`whitespace-nowrap px-3 py-1.5 rounded-full text-[11px] border transition shrink-0 ${selectedSubs.length===0 ? 'bg-[#F4F0E8] border-[#1C2536] text-[#12161F] font-medium' : 'bg-white border-[#E4DED2] text-[#12161F]/88 hover:border-[#A9A296]'}`}>All products <span className="tabular-nums text-[#6F685C]">{groupCounts[selectedCat] || 0}</span></button>
              {groupOf(selectedCat)!.subs.map(s=> (
                <button key={s.slug} onClick={()=>toggleArray(selectedSubs,setSelectedSubs,s.name)} aria-pressed={selectedSubs.includes(s.name)} className={`whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] border transition shrink-0 ${selectedSubs.includes(s.name) ? 'bg-[#F8920E] border-[#F8920E] text-[#12161F] font-medium' : 'bg-white border-[#E4DED2] text-[#12161F]/88 hover:border-[#A9A296] hover:bg-[#F4F0E8]'}`}>
                  {s.name} <span className={selectedSubs.includes(s.name) ? 'text-[#12161F]/80' : 'text-[#6F685C]'}>{subCounts[s.name] || 0}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* 4. MARKETPLACE — Premium minimal, dense */}
      <section id="marketplace" className="max-w-[1440px] mx-auto px-4 lg:px-6 py-6">
        <div className="mb-4">
          {/* Breadcrumbs — for /shop and /shop/[category] */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#12161F]/80 mb-3">
            <Link to="/" className="hover:text-[#12161F] hover:underline">Home</Link>
            <span className="text-[#6F685C]">/</span>
            <Link to="/shop" className="hover:text-[#12161F] hover:underline">Shop</Link>
            {initialCategory && initialCategory!=="All" && <><span className="text-[#6F685C]">/</span><span className="text-[#12161F] font-medium">{initialCategory}</span></>}
            {!initialCategory && selectedCat!=="All" && <><span className="text-[#6F685C]">/</span><span className="text-[#12161F] font-medium">{selectedCat}</span></>}
          </nav>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h2 className="text-[24px] lg:text-[28px] font-black tracking-[-0.02em] text-[#12161F]">Shop computers &amp; technology</h2>
              <p className="text-sm text-[#12161F]/80 mt-1">Explore reliable technology for work, business and everyday life.</p>
              {/* Category description — from actual catalogue data */}
              {(() => {
                const catDesc: Record<string,string> = {
                  "Computers & Systems": "Laptops, desktops, all-in-ones, workstations and mini PCs — checked and ready to work.",
                  "PC Components & Parts": "Build or upgrade — processors, motherboards, memory, graphics, power supplies, cases and cooling.",
                  "Storage Devices": "Internal and external SSDs and hard drives, flash drives and memory cards.",
                  "Monitors & Peripherals": "Monitors, keyboards, mice, webcams, headsets and projectors.",
                  "Cables & Accessories": "Video and USB cables, hubs, docks, bags, stands, UPS units and cleaning kits.",
                  "Networking": "Wi-Fi routers, modems, switches, access points, Ethernet cables and network cards.",
                  "Printers & Office Equipment": "Printers, scanners, ink, toner, paper and office supplies.",
                  "Software & Mobile Tech": "Software, antivirus, phones, tablets, power banks and gaming gear."
                };
                const desc = initialCategory && initialCategory!=="All" ? catDesc[initialCategory] : selectedCat!=="All" ? catDesc[selectedCat] : "Browse the full catalogue — every price and stock level is live.";
                return desc ? <p className="text-xs text-[#12161F]/72 mt-1 max-w-xl">{desc}</p> : null
              })()}
            </div>
            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-1 bg-white rounded-full p-1 border border-[#E4DED2]">
                <button onClick={()=>setCatalogueMode('featured')} className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${catalogueMode==='featured'?'bg-[#1C2536] text-white shadow-sm':'text-[#12161F]/88 hover:text-[#12161F]'}`}>Featured Products</button>
                <button onClick={()=>setCatalogueMode('all')} className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${catalogueMode==='all'?'bg-[#1C2536] text-white shadow-sm':'text-[#12161F]/88 hover:text-[#12161F]'}`}>All Products</button>
              </div>
              <span className="hidden lg:inline-flex px-2.5 py-1 rounded-full bg-white border border-[#E4DED2] text-xs text-[#12161F]/88">{displayProducts.length} products</span>
            </div>
          </div>
          {/* Relevant collection navigation — subcategory */}
          {(initialCategory && initialCategory!=="All" || selectedCat!=="All") && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(initialCategory==='Computers & Systems' || selectedCat==='Computers & Systems') && availableBrands.filter(b=> ["HP","Dell","Lenovo","Asus","Apple"].includes(b)).map(b=> (
                <button key={b} onClick={()=>{ setFBrands([b]); setSelectedCat('Computers & Systems'); setSelectedSubs([]); window.scrollTo({top: document.getElementById('marketplace')!.offsetTop - 100, behavior:'smooth'}) }} className="px-3 py-1.5 rounded-full bg-white border border-[#E4DED2] text-xs text-[#12161F] hover:border-[#A9A296] hover:bg-[#F4F0E8]">{b}</button>
              ))}
              {(initialCategory==='Printers & Office Equipment' || selectedCat==='Printers & Office Equipment') && ["Laser","Inkjet","Multifunction"].map(s=> (
                <button key={s} onClick={()=>{ setSearch(s); setSelectedCat('Printers & Office Equipment'); setSelectedSubs([]) }} className="px-3 py-1.5 rounded-full bg-white border border-[#E4DED2] text-xs text-[#12161F] hover:border-[#A9A296]">{s}</button>
              ))}
            </div>
          )}
          {/* Relevant collection navigation — show collections for this category */}
          {collections.filter(c=> c.is_active && (collectionMap[c.id]?.some((p:any)=> initialCategory ? p.category===initialCategory : selectedCat==="All" || p.category===selectedCat))).length>0 && (
            <div className="mt-3 flex gap-2 overflow-auto scrollbar-none pb-1">
              {collections.filter(c=> c.is_active && collectionMap[c.id]?.length>0 && (initialCategory ? collectionMap[c.id]?.some((p:any)=> p.category===initialCategory) : true)).slice(0,6).map(col=> (
                <button key={col.id} onClick={()=>{ const el=document.getElementById(`col-${col.id}`); if(el) el.scrollIntoView({behavior:'smooth', block:'start'}) }} className="whitespace-nowrap px-3 py-1.5 rounded-full bg-[#F4F0E8] border border-[#E4DED2] text-xs text-[#12161F] hover:border-[#A9A296]">{col.name}</button>
              ))}
            </div>
          )}
          {/* Catalogue controls: count, sorting, active filter chips */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#12161F]/80"><span className="font-semibold text-[#12161F]">{displayProducts.length}</span> available • {products.filter(p=>p.stock>0).length} in stock • Live inventory</span>
            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs text-[#12161F]/80 hidden sm:inline">Sort:</span>
              <select value={sortBy} onChange={e=>setSortBy(e.target.value)} className="bg-white border border-[#E4DED2] rounded-full px-3 py-1.5 text-xs font-medium text-[#12161F] outline-none">
                <option value="featured">Featured</option>
                <option value="newest">Newest arrivals</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
          {/* Active filter chips */}
          {(fBrands.length>0 || fCond.length>0 || fProc.length>0 || fRam.length>0 || fStor.length>0 || fGfx.length>0 || fAvail.length>0 || selectedCat!=="All" || selectedSubs.length>0 || search) && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {selectedCat!=="All" && <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1C2536] text-white text-xs">Category: {selectedCat} <button onClick={()=>{setSelectedCat("All"); setSelectedSubs([])}} className="ml-1 hover:text-white/80"><X size={12}/></button></span>}
              {selectedSubs.map(sn=> <span key={sn} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#1C2536] text-xs text-[#12161F]">{sn} <button onClick={()=>toggleArray(selectedSubs,setSelectedSubs,sn)} className="ml-1 text-[#6F685C] hover:text-[#12161F]"><X size={12}/></button></span>)}
              {search && <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E4DED2] text-xs">Search: “{search}” <button onClick={()=>setSearch("")} className="ml-1 text-[#6F685C] hover:text-[#12161F]"><X size={12}/></button></span>}
              {fBrands.map(b=> <span key={b} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E4DED2] text-xs">{b} <button onClick={()=>toggleArray(fBrands,setFBrands,b)} className="ml-1 text-[#6F685C] hover:text-[#12161F]"><X size={12}/></button></span>)}
              {fCond.map(c=> <span key={c} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E4DED2] text-xs">{c} <button onClick={()=>toggleArray(fCond,setFCond,c)} className="ml-1 text-[#6F685C] hover:text-[#12161F]"><X size={12}/></button></span>)}
              {fAvail.map(a=> <span key={a} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E4DED2] text-xs">{a} <button onClick={()=>toggleArray(fAvail,setFAvail,a)} className="ml-1 text-[#6F685C] hover:text-[#12161F]"><X size={12}/></button></span>)}
              <button onClick={()=>{setFBrands([]); setFCond([]); setFProc([]); setFRam([]); setFStor([]); setFGfx([]); setFAvail([]); setSelectedSubs([]); setPriceMin(0); setPriceMax(500000); setSelectedCat("All"); setSearch("")}} className="text-xs font-medium text-[#1C2536] hover:underline ml-1">Clear All</button>
            </div>
          )}
        </div>
        <div className="flex flex-col lg:flex-row gap-5">
          {/* Desktop filter sidebar — premium minimal */}
          <aside className="hidden lg:block w-[260px] shrink-0">
            <div className="bg-white rounded-2xl border border-[#E4DED2] overflow-hidden sticky top-[120px]">
              <div className="px-4 py-3 border-b border-[#E4DED2] flex items-center justify-between bg-[#F4F0E8]/50">
                <h3 className="font-semibold text-xs tracking-wide text-[#12161F] flex items-center gap-2"><SlidersHorizontal size={13} className="text-[#6F685C]"/> Filters</h3>
                <button onClick={()=>{
                  setFBrands([]); setFCond([]); setFProc([]); setFRam([]); setFStor([]); setFGfx([]); setFAvail([]); setPriceMin(0); setPriceMax(500000)
                }} className="text-xs font-medium text-[#1C2536] hover:text-[#0B1220] hover:underline">Clear all</button>
              </div>
              <div className="p-4 space-y-4 max-h-[calc(100vh-160px)] overflow-auto">
                <div className="border-b border-[#E4DED2]/60 pb-4">
                  <h4 className="text-xs font-semibold tracking-wide text-[#12161F] mb-2">Brand</h4>
                  <div className="space-y-1.5 max-h-36 overflow-auto pr-1">
                    {availableBrands.map(b=>(
                      <label key={b} className="flex items-center gap-2 text-xs cursor-pointer text-[#12161F]/80 hover:text-[#12161F]">
                        <input type="checkbox" checked={fBrands.includes(b)} onChange={()=>toggleArray(fBrands,setFBrands,b)} className="rounded-[4px] border-[#A9A296] text-[#1C2536] focus:ring-[#1C2536] focus:ring-1 w-3.5 h-3.5" /> {b}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="border-b border-[#E4DED2]/60 pb-4">
                  <h4 className="text-xs font-semibold tracking-wide text-[#12161F] mb-2">Price (KES)</h4>
                  <div className="flex items-center gap-2">
                    <input type="number" value={priceMin} onChange={e=>setPriceMin(Number(e.target.value)||0)} className="w-full border border-[#E4DED2] rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-[#1C2536] focus:bg-white bg-[#F4F0E8]" placeholder="Min" />
                    <span className="text-[#6F685C]">—</span>
                    <input type="number" value={priceMax} onChange={e=>setPriceMax(Number(e.target.value)||0)} className="w-full border border-[#E4DED2] rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-[#1C2536] focus:bg-white bg-[#F4F0E8]" placeholder="Max" />
                  </div>
                  <input type="range" min={0} max={500000} step={5000} value={priceMax} onChange={e=>setPriceMax(Number(e.target.value))} className="w-full mt-3 accent-[#1C2536]" />
                  <div className="flex justify-between text-xs text-[#12161F]/80 mt-1"><span>{formatKES(priceMin)}</span><span>{formatKES(priceMax)}</span></div>
                </div>
                <CategoryFilter selected={selectedCat} subs={selectedSubs} groupCounts={groupCounts} subCounts={subCounts} onGroup={g=>{ setSelectedCat(g); setSelectedSubs([]) }} onSub={s=>toggleArray(selectedSubs,setSelectedSubs,s)} />
                <FilterGroup title="Condition" options={CONDITIONS} selected={fCond} onToggle={v=>toggleArray(fCond,setFCond,v)} />
                {/* Hide irrelevant filters: printers/photocopiers should not show laptop RAM/Processor */}
                {(selectedCat==="All" || ["Laptops","Desktops","Components"].includes(selectedCat)) && (
                  <>
                    <FilterGroup title="Processor" options={PROCESSORS} selected={fProc} onToggle={v=>toggleArray(fProc,setFProc,v)} />
                    <FilterGroup title="RAM" options={RAMS} selected={fRam} onToggle={v=>toggleArray(fRam,setFRam,v)} />
                    <FilterGroup title="Storage" options={STORAGES} selected={fStor} onToggle={v=>toggleArray(fStor,setFStor,v)} />
                    <FilterGroup title="Graphics" options={GRAPHICS} selected={fGfx} onToggle={v=>toggleArray(fGfx,setFGfx,v)} />
                  </>
                )}
                {(selectedCat==="Printers" || selectedCat==="Photocopiers") && (
                  <div className="text-xs text-[#12161F]/72 bg-[#F4F0E8] rounded-xl p-3 border border-[#E4DED2]">Printer filters: Brand, Condition, Price, Availability — RAM/Processor not applicable.</div>
                )}
                <FilterGroup title="Availability" options={AVAIL} selected={fAvail} onToggle={v=>toggleArray(fAvail,setFAvail,v)} />
                <div className="bg-[#12161F] rounded-xl p-4 text-white">
                  <h4 className="font-semibold text-xs flex items-center gap-2"><ClipboardList size={13} className="text-[#6F685C]"/> Bulk procurement</h4>
                  <p className="text-xs text-white/82 mt-1.5 leading-relaxed">Volume pricing for 5+ units. Add to quotation and send via WhatsApp or email.</p>
                  <button onClick={()=>setShowQuote(true)} className="mt-3 w-full bg-white text-[#12161F] rounded-full py-2 text-xs font-semibold hover:bg-[#F4F0E8] transition">Request Bulk Quotation</button>
                </div>
              </div>
            </div>
          </aside>

          {/* Listings */}
          <div className="flex-1 min-w-0">
            {/* Catalogue view controls — dense, premium */}
            <div className="bg-white rounded-2xl border border-[#E4DED2] p-3 flex flex-wrap items-center gap-3 mb-4">
              <div className="flex items-center gap-2">
                <button onClick={()=>setShowFilters(true)} className="lg:hidden inline-flex items-center gap-2 border border-[#E4DED2] bg-white px-3.5 py-2 rounded-full text-xs font-medium text-[#12161F] hover:border-[#A9A296]"><SlidersHorizontal size={14}/> Filters { (fBrands.length+fCond.length+fProc.length+fRam.length+fStor.length+fGfx.length+fAvail.length)>0 && <span className="bg-[#1C2536] text-white text-[10px] px-1.5 py-0.5 rounded-full">{fBrands.length+fCond.length+fProc.length+fRam.length+fStor.length+fGfx.length+fAvail.length}</span>}</button>
                <span className="text-xs text-[#12161F]/80 hidden sm:inline"><span className="font-semibold text-[#12161F]">{displayProducts.length}</span> products • Live inventory</span>
                <span className="text-xs text-[#12161F]/80 sm:hidden font-medium">{displayProducts.length} items</span>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <div className="hidden md:flex items-center gap-1 bg-[#F4F0E8] rounded-full p-1 border border-[#E4DED2]">
                  <button onClick={()=>setViewMode('grid')} aria-label="Grid view" className={`p-1.5 rounded-full transition ${viewMode==='grid'?'bg-white shadow-sm text-[#12161F] border border-[#E4DED2]':'text-[#6F685C] hover:text-[#12161F]'}`}><Layout size={14}/></button>
                  <button onClick={()=>setViewMode('list')} aria-label="List view" className={`p-1.5 rounded-full transition ${viewMode==='list'?'bg-white shadow-sm text-[#12161F] border border-[#E4DED2]':'text-[#6F685C] hover:text-[#12161F]'}`}><Layers size={14}/></button>
                </div>
                <div className="hidden sm:flex items-center gap-2 text-xs text-[#12161F]/80">
                  <span className="text-[#6F685C]">View:</span>
                  <span className={`px-2 py-1 rounded-full border text-xs ${catalogueMode==='featured'?'bg-[#F4F0E8] border-[#1C2536] text-[#1C2536]':'bg-white border-[#E4DED2]'}`}>Featured</span>
                  <span className={`px-2 py-1 rounded-full border text-xs ${catalogueMode==='all'?'bg-[#F4F0E8] border-[#1C2536] text-[#1C2536]':'bg-white border-[#E4DED2]'}`}>All</span>
                </div>
              </div>
            </div>

            {/* Featured — dense premium, graceful fallback to all */}
            {catalogueMode==='featured' && (
              <div className="mb-5">
                <div className="flex items-center gap-2.5 mb-3">
                  <span className="bg-[#1C2536] text-white text-[10px] font-semibold tracking-widest px-2.5 py-1 rounded-full">FEATURED</span>
                  <h2 className="font-semibold text-sm text-[#12161F]">Featured Products</h2>
                  <span className="text-xs text-[#12161F]/72 hidden sm:inline">— curated, high-availability</span>
                  <span className="ml-auto text-xs text-[#12161F]/72">{featured.length>0 ? `${featured.length} featured` : 'No featured — showing all'}</span>
                </div>
                {featured.length>0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                    {featured.slice(0,8).map((p, idx)=> (
                      <ProductCard key={'f'+p.id} p={p} view="grid" priority={idx<4} wishlist={wishlist} compare={compare} quoteItems={quoteItems} onWish={toggleWish} onCompare={toggleCompare} onQuote={toggleQuote} onAdd={addToCart} onWhats={whatsappEnquiry} onView={setSelectedProduct} />
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-[#E4DED2] p-6 text-center">
                    <p className="text-sm text-[#12161F]/88">No featured products selected — showing complete catalogue below.</p>
                  </div>
                )}
              </div>
            )}

            {/* All products — dense catalogue (5/4/3/2) */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-sm text-[#12161F]">{catalogueMode==='featured' && featured.length>0 ? 'All Products' : 'Catalogue'} {selectedCat!=="All" && <span className="text-[#12161F]/72 font-normal">/ {selectedCat}</span>}{selectedSubs.length>0 && <span className="text-[#12161F]/72 font-normal"> / {selectedSubs.join(', ')}</span>}</h2>
                <span className="text-xs text-[#12161F]/72">{displayProducts.length} results • {sortBy==='featured'?'Featured': sortBy==='newest'?'Newest': sortBy==='price-asc'?'Low to High':'High to Low'} • Paystack • Guest checkout</span>
              </div>
              {fetchError ? (
                <div className="bg-white rounded-2xl border border-red-200 p-8 text-center" role="alert">
                  <AlertTriangle className="mx-auto text-red-400 mb-3" size={28}/>
                  <p className="font-medium text-[#12161F]">Failed to load catalogue</p>
                  <p className="text-sm text-[#12161F]/80 mt-1">{fetchError}</p>
                  <button onClick={fetchProducts} className="mt-4 bg-[#1C2536] text-white px-6 py-2.5 rounded-full text-xs font-medium hover:bg-[#0B1220] transition">Retry</button>
                </div>
              ) : loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3" aria-busy="true" aria-label="Loading products">
                  {Array.from({length:10}).map((_,i)=><div key={i} className="bg-white rounded-2xl border border-[#E4DED2] p-3 animate-pulse"><div className="h-32 bg-[#F4F0E8] rounded-xl mb-3"/><div className="h-3 bg-[#F4F0E8] rounded mb-2"/><div className="h-3 bg-[#F4F0E8] rounded w-2/3"/></div>)}
                </div>
              ) : displayProducts.length===0 ? (
                <div className="bg-white rounded-2xl border border-[#E4DED2] p-10 text-center" role="status">
                  <Search className="mx-auto text-[#6F685C] mb-3" size={28}/>
                  <p className="font-medium text-[#12161F]">No products match your filters</p>
                  <p className="text-sm text-[#12161F]/80 mt-1">Try adjusting filters, clear selected chips, or search with different specs.</p>
                  <div className="flex flex-wrap gap-2 justify-center mt-4">
                    <button onClick={()=>{setSearch(""); setFBrands([]); setFCond([]); setFProc([]); setFRam([]); setFStor([]); setFGfx([]); setFAvail([]); setSelectedSubs([]); setSelectedCat("All"); setPriceMin(0); setPriceMax(500000)}} className="bg-[#12161F] text-white px-6 py-2.5 rounded-full text-xs font-medium hover:bg-[#12161F] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2536]">Clear Filters</button>
                    <button onClick={()=>setCatalogueMode('all')} className="bg-white border border-[#E4DED2] text-[#12161F] px-6 py-2.5 rounded-full text-xs font-medium hover:border-[#A9A296] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2536]">View All Products</button>
                  </div>
                  {products.length===0 && <p className="text-xs text-[#6F685C] mt-3">Catalogue is currently empty — check back soon or contact support.</p>}
                </div>
              ) : (
                <>
                  <div className={viewMode==='grid'?"grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3":"grid grid-cols-1 gap-3"} role="list">
                    {paginatedProducts.map((p, idx)=> (
                      <ProductCard key={p.id} p={p} view={viewMode} priority={idx<8} wishlist={wishlist} compare={compare} quoteItems={quoteItems} onWish={toggleWish} onCompare={toggleCompare} onQuote={toggleQuote} onAdd={addToCart} onWhats={whatsappEnquiry} onView={setSelectedProduct} />
                    ))}
                  </div>
                  {paginatedProducts.length < displayProducts.length && (
                    <div className="mt-6 flex flex-col items-center gap-3">
                      <p className="text-xs text-[#12161F]/80">Showing {paginatedProducts.length} of {displayProducts.length} products</p>
                      <button onClick={()=>setPage(p=>p+1)} className="bg-white border border-[#E4DED2] text-[#12161F] px-6 py-2.5 rounded-full text-sm font-medium hover:border-[#A9A296] hover:bg-[#F4F0E8] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2536]">Load more</button>
                    </div>
                  )}
                  {paginatedProducts.length===displayProducts.length && displayProducts.length>pageSize && (
                    <p className="text-xs text-[#12161F]/72 text-center mt-4">All {displayProducts.length} products loaded</p>
                  )}
                </>
              )}
            </div>

                        {/* Curated product collections — server-side curated */}
                        {collections.length>0 && (
                          <div className="mt-8">
                            <div className="flex items-center justify-between mb-3">
                              <h2 className="font-semibold text-sm text-[#12161F] flex items-center gap-2"><span className="w-1 h-4 bg-[#1C2536] rounded-full"></span> Curated Collections</h2>
                              <span className="text-xs text-[#12161F]/72">Chosen by our team</span>
                            </div>
                            <div className="space-y-6">
                              {collections.filter(c=> c.is_active && collectionMap[c.id]?.length>0).sort((a,b)=> a.display_order - b.display_order).slice(0,4).map(col=> (
                                <div key={col.id} className="bg-white rounded-2xl border border-[#E4DED2] p-3">
                                  <div className="flex items-center gap-2 mb-3">
                                    {col.cover_image_path ? <img src={col.cover_image_path} alt="" loading="lazy" decoding="async" className="w-8 h-8 rounded-lg object-cover border border-[#E4DED2]" onError={e=> (e.target as HTMLImageElement).style.display='none'} /> : <div className="w-8 h-8 rounded-lg bg-[#F4F0E8] border border-[#E4DED2] grid place-items-center"><Layers size={14} className="text-[#6F685C]"/></div>}
                                    <div><div className="font-semibold text-sm text-[#12161F]">{col.name}</div><div className="text-xs text-[#12161F]/72 line-clamp-1">{col.description}</div></div>
                                    <span className="ml-auto text-xs bg-[#F4F0E8] border border-[#E4DED2] px-2 py-1 rounded-full">{collectionMap[col.id]?.length} products</span>
                                  </div>
                                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                                    {collectionMap[col.id]?.slice(0,4).map((cp:any)=> (
                                      <ProductCard key={`cur-${col.id}-${cp.id}`} p={cp} view="grid" priority={false} wishlist={wishlist} compare={compare} quoteItems={quoteItems} onWish={toggleWish} onCompare={toggleCompare} onQuote={toggleQuote} onAdd={addToCart} onWhats={whatsappEnquiry} onView={setSelectedProduct} />
                                    ))}
                                  </div>
                                </div>
                              ))}
                              {collections.filter(c=> c.is_active && collectionMap[c.id]?.length>0).length===0 && (
                                <div className="bg-white rounded-2xl border border-[#E4DED2] p-6 text-center text-sm text-[#12161F]/80">No published collections with products yet — administrators can create them in the dashboard.</div>
                              )}
                            </div>
                          </div>
                        )}
                        {collections.length===0 && (
                          <div className="mt-8 bg-white rounded-2xl border border-[#E4DED2] p-4 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#F4F0E8] border border-[#E4DED2] grid place-items-center"><Layers size={14} className="text-[#6F685C]"/></div>
                            <div><div className="font-medium text-sm text-[#12161F]">Curated Collections</div><div className="text-xs text-[#12161F]/72">New collections will appear here soon</div></div>
                          </div>
                        )}
                                                {/* 5. Trending brand logo marquee — slow leftward loop with soft edges */}
            <div className="mt-8 bg-white rounded-2xl border border-zinc-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="label-mono text-ink-soft">Trending Brands We Guarantee</div>
                <div className="hidden sm:flex items-center gap-1.5 whitespace-nowrap text-[11px] text-ink-soft"><ShieldCheck size={12} className="text-ink-2"/> Warranty • <Truck size={12} className="text-ink-2"/> Delivery & Collection • <Award size={12} className="text-ink-2"/> Genuine stock</div>
              </div>
              <div className="marquee-mask mt-4 overflow-hidden">
                <div className="marquee-track flex">
                  {[0,1].map(copy=>(
                    <div key={copy} className="flex shrink-0 gap-3 pr-3" aria-hidden={copy===1}>
                      {PARTNER_LOGOS.map(b=>(<BrandMark key={`${copy}-${b.slug}`} name={b.name} slug={b.slug} />))}
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">500+ corporate clients</span>
                <span className="px-2.5 py-1 rounded-full bg-zinc-50 text-zinc-600 border border-zinc-200">Countrywide delivery · 1-3 days</span>
                <span className="px-2.5 py-1 rounded-full bg-zinc-50 text-zinc-600 border border-zinc-200">LPO accepted for institutions</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. WEB DESIGN SECTION */}
      <section id="webdesign" className="relative border-t border-white/10 bg-[#12161F] text-white">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-14 lg:py-20">
          {/* Section head */}
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 pb-8 border-b border-white/10">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#F8920E]" />
                <span className="label-mono text-white/72">Web Design Services</span>
              </div>
              <h2 className="mt-5 font-serif text-[32px] sm:text-[42px] lg:text-[50px] leading-[1.06] tracking-[-0.01em] text-white">
                Your business deserves a<br className="hidden sm:block" />
                <span className="italic text-white/85"> better digital presence.</span>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-white/55 lg:text-right">
              We plan, design and build websites that present your business clearly — and stay easy to run after launch.
            </p>
          </div>

          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-16 pt-10 lg:pt-12 items-center">
            {/* Copy and services */}
            <div>
              <p className="text-[15px] leading-relaxed text-white/88 max-w-xl">
                From a first business site to a full online store, every project starts with your requirements. Scope, content and integrations are written down before work begins.
              </p>

              <div className="mt-8 border-t border-white/10">
                {[
                  {n:'01', t:'Business websites', d:'A clear, credible home for your company, services and contact details.'},
                  {n:'02', t:'Online stores', d:'Product catalogue, cart and checkout, built around the payments you use.'},
                  {n:'03', t:'Redesigns and landing pages', d:'Better structure, faster pages and one clear message per page.'},
                ].map(s=> (
                  <div key={s.n} className="flex gap-4 sm:gap-6 py-4 border-b border-white/10">
                    <span className="label-mono text-[#F8920E]/80 pt-1">{s.n}</span>
                    <div className="min-w-0">
                      <h3 className="font-serif text-lg sm:text-xl text-white">{s.t}</h3>
                      <p className="text-sm text-white/55 mt-1 leading-relaxed">{s.d}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="/web-design/request" className="inline-flex items-center gap-2 rounded-full bg-[#F8920E] px-6 py-3 text-sm font-semibold text-[#12161F] transition hover:bg-[#E07F05]">
                  Request a quotation <ArrowRight size={16} />
                </a>
                <a href="/web-design" className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-sm font-medium text-white/80 transition hover:border-white/30 hover:text-white">
                  About this service
                </a>
              </div>
            </div>

            {/* Device mock */}
            <div className="relative mx-auto w-full max-w-[420px]">
              <div className="rounded-[18px] border border-white/10 bg-white/[0.04] p-2 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
                <div className="overflow-hidden rounded-[12px] bg-[#F7F5F1]">
                  <div className="flex h-9 items-center gap-1.5 border-b border-[#E4DED2] bg-[#EFEAE0] px-3">
                    <span className="h-2 w-2 rounded-full bg-[#D8D1C4]" />
                    <span className="h-2 w-2 rounded-full bg-[#D8D1C4]" />
                    <span className="h-2 w-2 rounded-full bg-[#D8D1C4]" />
                    <span className="ml-3 flex h-5 flex-1 items-center rounded-full border border-[#E4DED2] bg-white px-2 font-mono text-[9px] text-[#6F685C]">scorptec.shop</span>
                  </div>
                  <div className="p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <span className="label-mono text-[9px] text-[#12161F]/72">SCORPTEC</span>
                      <div className="flex gap-3">
                        <span className="h-1 w-6 rounded-full bg-[#12161F]/15" />
                        <span className="h-1 w-6 rounded-full bg-[#12161F]/15" />
                        <span className="h-1 w-6 rounded-full bg-[#12161F]/15" />
                      </div>
                    </div>
                    <h3 className="mt-5 font-serif text-[22px] sm:text-[26px] leading-[1.12] text-[#12161F]">Hardware,<br />handled properly.</h3>
                    <div className="mt-3 space-y-1.5">
                      <span className="block h-1.5 w-11/12 rounded-full bg-[#12161F]/10" />
                      <span className="block h-1.5 w-2/3 rounded-full bg-[#12161F]/10" />
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-[#F8920E] px-3 py-1.5 text-[9px] font-semibold text-[#12161F]">Shop the catalogue <ArrowRight size={9} /></span>
                    <div className="mt-5 grid grid-cols-3 gap-2">
                      {[0,1,2].map(i=> (
                        <div key={i} className="rounded-lg border border-[#E4DED2] bg-white p-1.5">
                          <div className="h-10 rounded bg-[#F4F0E8]" />
                          <div className="mt-1.5 h-1 w-3/4 rounded-full bg-[#12161F]/10" />
                          <div className="mt-1 h-1 w-1/2 rounded-full bg-[#12161F]/10" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              {/* Phone */}
              <div className="absolute -bottom-6 -right-2 hidden w-[104px] sm:block">
                <div className="overflow-hidden rounded-[16px] border border-white/15 bg-[#12161F] p-1.5 shadow-2xl">
                  <div className="overflow-hidden rounded-[11px] bg-[#F7F5F1]">
                    <div className="mx-auto mt-2 h-1 w-8 rounded-full bg-[#12161F]/15" />
                    <div className="p-2">
                      <div className="h-14 rounded-lg bg-[#F4F0E8]" />
                      <div className="mt-1.5 h-1 w-3/4 rounded-full bg-[#12161F]/10" />
                      <div className="mt-1 h-1 w-1/2 rounded-full bg-[#12161F]/10" />
                      <div className="mt-2 h-5 rounded-full bg-[#F8920E]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quiet facts strip */}
          <div className="mt-14 grid sm:grid-cols-3 gap-px bg-white/10 border-y border-white/10">
            {[
              ['Written scope', 'A fixed scope and quotation before the build starts.'],
              ['Built to last', 'Clean code, fast pages and search foundations.'],
              ['Support after launch', 'Handover notes and support where agreed.'],
            ].map(([t,d])=> (
              <div key={t} className="bg-[#12161F] px-1 sm:px-6 py-4">
                <div className="text-sm font-medium text-white">{t}</div>
                <div className="text-xs text-white/45 mt-1 leading-relaxed">{d}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-white/45">
            <span>Website questions? WhatsApp <a href={waLink(STUDIO_CONTACT, 'Hello SCORPTEC, I would like to ask about a website project.')} target="_blank" rel="noopener noreferrer" className="text-white/88 underline hover:text-white">{STUDIO_CONTACT.whatsappDisplay}</a></span>
            <span className="hidden sm:inline text-white/20">·</span>
            <a href={`mailto:${STUDIO_CONTACT.email}`} className="text-white/88 underline hover:text-white">{STUDIO_CONTACT.email}</a>
          </div>
        </div>
      </section>

      {/* 7. PORTFOLIO DESIGN SECTION */}
      <section id="portfolio" className="border-y border-[#E4DED2] bg-[#F7F5F1]">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-16 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            {/* Left: the argument */}
            <div className="lg:col-span-5">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#F8920E]" />
                <span className="label-mono text-[#5A6068]">Portfolio Design</span>
              </div>
              <h2 className="mt-5 font-serif text-[34px] sm:text-[42px] lg:text-[46px] leading-[1.06] tracking-[-0.01em] text-[#12161F]">
                Work that is worth<br className="hidden sm:block" /> <span className="italic">a second look.</span>
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#12161F]/65">
                A quiet, well-built site for your work. Six layouts below show the range — each one is written for your field, then built to load fast.
              </p>
              <ul className="mt-8 divide-y divide-[#E4DED2] border-y border-[#E4DED2]">
                {[
                  'Layouts for photography, architecture, engineering, arts and CVs',
                  'Gallery, case-study, video and testimonial sections',
                  'Search setup, share images and visitor analytics',
                ].map((line,i)=> (
                  <li key={line} className="flex items-baseline gap-4 py-3.5">
                    <span className="label-mono text-[#6F685C]">0{i+1}</span>
                    <span className="text-sm leading-relaxed text-[#12161F]/80">{line}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button onClick={()=>setShowEnquiry("portfolio")} className="inline-flex items-center gap-2 rounded-full bg-[#F8920E] px-6 py-3 text-sm font-semibold text-[#12161F] transition hover:bg-[#E07F05]">Request a portfolio <ArrowRight size={16}/></button>
                <a href="#ourwork" className="inline-flex items-center gap-2 rounded-full border border-[#12161F]/15 px-5 py-3 text-sm font-medium text-[#12161F]/88 transition hover:border-[#12161F]/40 hover:text-[#12161F]">See our work</a>
              </div>
              <div className="mt-7 flex items-start gap-2 text-[12px] leading-relaxed text-[#12161F]/72">
                <Info size={12} className="mt-1 shrink-0"/> Each portfolio includes your own domain, search setup and one year of support.
              </div>
              <div className="mt-3 text-[12px] leading-relaxed text-[#12161F]/72">
                Portfolio questions? WhatsApp <a href={waLink(STUDIO_CONTACT, 'Hello SCORPTEC, I would like to ask about portfolio design.')} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#12161F]/88 underline hover:text-[#12161F]">{STUDIO_CONTACT.whatsappDisplay}</a> or email <a href={`mailto:${STUDIO_CONTACT.email}`} className="font-semibold text-[#12161F]/88 underline hover:text-[#12161F]">{STUDIO_CONTACT.email}</a>.
              </div>
            </div>

            {/* Right: the showcases */}
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between pb-3 border-b border-[#E4DED2]">
                <span className="label-mono text-[#5A6068]">Selected layouts</span>
                <span className="label-mono text-[#6F685C]">06 examples</span>
              </div>
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                {[
                  {name:"Creative Director", role:"Photography · Nairobi", img:"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=480&q=80"},
                  {name:"Architect Studio", role:"Architecture · Mombasa", img:"https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=480&q=80"},
                  {name:"Engineer CV", role:"CV & case studies", img:"https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=480&q=80"},
                  {name:"Artist Folio", role:"Gallery & shop", img:"https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=480&q=80"},
                  {name:"Consultant", role:"Services & writing", img:"https://images.unsplash.com/photo-1553877522-43269d4ea984?w=480&q=80"},
                  {name:"Developer", role:"Code & demos", img:"https://images.unsplash.com/photo-1555099962-4199c345e5dd?w=480&q=80"},
                ].map(card=> (
                  <figure key={card.name} className="group relative overflow-hidden rounded-[18px] border border-[#E4DED2] bg-[#F4F0E8] shadow-[0_1px_2px_rgba(18,22,31,0.04)] transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-[#12161F]/20 hover:shadow-[0_22px_44px_-26px_rgba(18,22,31,0.55)]">
                    <div className="aspect-[4/5] overflow-hidden">
                      <img src={card.img} alt={card.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.07]" />
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#0B1220]/85 via-[#0B1220]/35 to-transparent" />
                    <figcaption className="absolute inset-x-0 bottom-0 p-4">
                      <div className="font-serif text-[17px] leading-tight text-white">{card.name}</div>
                      <div className="mt-1 label-mono text-[10px] text-white/82">{card.role}</div>
                      <span className="mt-2 block h-px w-0 bg-[#F8920E] transition-all duration-500 ease-out group-hover:w-10" />
                    </figcaption>
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#12161F] opacity-0 translate-y-1 transition-all duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100"><Eye size={10}/> Preview</span>
                  </figure>
                ))}
              </div>
              <p className="mt-5 text-[12px] text-[#12161F]/45">Layouts above are design directions. Your site is drawn around your own work.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. IT SERVICES */}
      <section id="itservices" className="border-y border-[#E4DED2] bg-white">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-16 lg:py-24">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 pb-8 border-b border-[#E4DED2]">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#F8920E]" />
                <span className="label-mono text-[#5A6068]">IT Services</span>
              </div>
              <h2 className="mt-5 font-serif text-[34px] sm:text-[42px] lg:text-[46px] leading-[1.06] tracking-[-0.01em] text-[#12161F]">
                Repairs and upgrades,<br className="hidden sm:block" /> <span className="italic">done properly.</span>
              </h2>
            </div>
            <div className="max-w-md lg:text-right">
              <p className="text-[15px] leading-relaxed text-[#12161F]/65">On-site and workshop support for homes, small teams and institutions. Genuine parts, a written job sheet and warranty on every repair.</p>
              <button onClick={()=>openEnquiry("it")} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#12161F] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0B1220]"><Phone size={15}/> Book a technician</button>
            </div>
          </div>

          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[#E4DED2] border border-[#E4DED2] rounded-2xl overflow-hidden">
            {[
              {icon:Monitor,title:"Computer repairs",desc:"Diagnostics, motherboard, screen, keyboard, power and peripheral repairs.", points:["Same-day diagnostics","Genuine spares","3-month service warranty"]},
              {icon:Settings,title:"Maintenance",desc:"Preventive care for labs, offices and homes — cleaning, optimization, updates.", points:["Monthly or quarterly plans","Asset reporting","On-site visits"]},
              {icon:Wrench,title:"Laptop troubleshooting",desc:"Overheating, battery, hinge, performance and connectivity fixes.", points:["HP, Dell and Lenovo experts","Liquid-damage care","Data-safe handling"]},
              {icon:Cpu,title:"Hardware upgrades",desc:"RAM, SSD, GPU, CPU and network upgrades to extend device life.", points:["Compatibility checks","Cloning and migration","Performance testing"]},
              {icon:HardDrive,title:"Hardware replacement",desc:"OEM and OEM-equivalent replacements sourced with warranty.", points:["Screens and batteries","Motherboards","Adapters and keyboards"]},
              {icon:Database,title:"Software installation and support",desc:"OS, drivers, productivity suites, antivirus and line-of-business apps.", points:["Licensed installs","Backup and restore","Training and handover"]},
            ].map((s)=> (
              <div key={s.title} className="group flex flex-col bg-white p-5 transition-colors duration-300 hover:bg-[#F7F5F1]">
                <div className="flex items-start gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#12161F]/10 text-[#12161F]/72 transition-colors duration-300 group-hover:border-[#F8920E]/40 group-hover:bg-[#F8920E]/10 group-hover:text-[#B86A05]">
                    <s.icon size={15} />
                  </span>
                  <h3 className="pt-1 text-[14px] font-semibold leading-tight text-[#12161F]">{s.title}</h3>
                </div>
                <p className="mt-2.5 text-[12px] leading-relaxed text-[#12161F]/55">{s.desc}</p>
                <ul className="mt-3 space-y-1">
                  {s.points.map(pt=> <li key={pt} className="flex gap-1.5 text-[11.5px] leading-snug text-[#12161F]/65"><span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-[#F8920E]" />{pt}</li>)}
                </ul>
                <div className="mt-auto pt-4">
                  <button onClick={()=>openEnquiry("it", s.title)} className="flex w-full items-center justify-between gap-2 rounded-full border border-[#12161F]/15 px-4 py-2 text-[12px] font-semibold text-[#12161F] transition duration-300 group-hover:border-[#12161F] group-hover:bg-[#12161F] group-hover:text-white">
                    Book this service <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-[#E4DED2] pt-5 text-[12px] text-[#12161F]/55">
            <span className="inline-flex items-center gap-2"><ShieldCheck size={14} className="text-[#12161F]/35"/> Warranty-backed — every repair comes with a job sheet</span>
            <span className="inline-flex items-center gap-2"><Truck size={14} className="text-[#12161F]/35"/> Pickup and return countrywide</span>
            <a href={`tel:+${STORE_CONTACT.whatsapp}`} className="inline-flex items-center gap-2 font-semibold text-[#12161F]/88 transition hover:text-[#12161F]"><Phone size={14}/> {STORE_CONTACT.whatsappDisplay}</a>
          </div>
        </div>
      </section>

      {/* 9. OUR WORK & ACCOMPLISHMENTS */}
      <section id="ourwork" className="bg-white border-y border-zinc-200">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-10 lg:py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-full px-3 py-1 text-[11px] font-bold tracking-widest"><Award size={12}/> OUR WORK & ACCOMPLISHMENTS</div>
              <h2 className="text-[26px] lg:text-[32px] font-black leading-none mt-3 text-[#12161F]">Real projects. Real delivery.</h2>
              <p className="text-sm text-zinc-600 mt-2">Technology supply, repairs, installations, websites and portfolio builds.</p>
            </div>
            <div className="flex gap-2 text-[11px] font-bold">
              <span className="bg-[#12161F] text-white px-3 py-1.5 rounded-full">All</span>
              <span className="border border-zinc-200 px-3 py-1.5 rounded-full bg-zinc-50">Supply</span>
              <span className="border border-zinc-200 px-3 py-1.5 rounded-full bg-zinc-50 hidden sm:inline">Websites</span>
              <span className="border border-zinc-200 px-3 py-1.5 rounded-full bg-zinc-50 hidden sm:inline">Installations</span>
            </div>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
            {(projects.length?projects:[
              {id:1,title:"University Computer Lab Supply — 120 Units",category:"Technology Supply",description:"End-to-end procurement for JKUAT lab: 80 desktops, 40 laptops, networking and warranty SLA.",image:"https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600&q=80",client:"JKUAT",completed_at:"2026",tags:["bulk","warranty"]},
              {id:2,title:"Corporate Website + SEO for Logistics Co.",category:"Websites",description:"Bilingual marketing site, blog, quote engine and local SEO — 340% organic growth.",image:"https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&q=80",client:"Sendy Logistics",completed_at:"2025",tags:["seo","paystack"]},
              {id:3,title:"ISP Network Installation — Westlands Office Park",category:"Installations",description:"Structured cabling, UniFi, firewall and 48-point patch panel with documentation.",image:"https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&q=80",client:"Westlands Park",completed_at:"2025",tags:["networking"]},
              {id:4,title:"Hospital Laptop Fleet Repair — 65 Units",category:"Repairs",description:"Batch diagnostics, battery/SSD upgrades and imaging for Aga Khan outreach clinics.",image:"https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=600&q=80",client:"Aga Khan",completed_at:"2026",tags:["repairs","upgrade"]},
              {id:5,title:"Portfolio for Award-Winning Architect",category:"Portfolio Design",description:"Minimal portfolio with project filters, lightbox and inquiry CRM integration.",image:"https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&q=80",client:"Studio Atelier",completed_at:"2025",tags:["portfolio"]},
              {id:6,title:"Retail POS & Inventory System Rollout",category:"Installations",description:"20-store rollout: POS, barcode, receipt printers and staff training.",image:"https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&q=80",client:"Naivas",completed_at:"2024",tags:["pos","training"]},
            ] as any).slice(0,6).map((pr:Project)=>(
              <div key={pr.id} className="rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-50 group hover:shadow-lg transition">
                <div className="h-44 overflow-hidden bg-white"><img src={pr.image} alt={pr.title} loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-[1.02] transition" /></div>
                <div className="p-4 bg-white">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black tracking-widest px-2 py-1 rounded-full bg-[#12161F] text-white">{pr.category.toUpperCase()}</span>
                    <span className="text-[11px] text-zinc-500">{pr.completed_at} • {pr.client}</span>
                  </div>
                  <h3 className="font-black text-sm leading-tight mt-2 line-clamp-2">{pr.title}</h3>
                  <p className="text-xs text-zinc-600 leading-relaxed mt-1 line-clamp-2">{pr.description}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#1C2536] inline-flex items-center gap-1">View case study <ArrowUpRight size={12}/></span>
                    <span className="text-[11px] text-zinc-400">Warranty included</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 grid grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              {k:"Projects",v:"300+"},{k:"Devices supplied",v:"5,200+"},{k:"Institutions",v:"80+"},{k:"Uptime SLA",v:"99.2%"},{k:"Warranty claims",v:"<2%"},{k:"NPS",v:"72"}
            ].map(s=>(
              <div key={s.k} className="bg-[#12161F] text-white rounded-2xl p-4 text-center">
                <div className="font-black text-lg leading-none">{s.v}</div>
                <div className="text-[11px] text-white/82 mt-1">{s.k}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. FOOTER */}
      <footer className="relative isolate overflow-hidden bg-[#0C1017] text-zinc-300">
        <img
          src="/img/footer-focus.webp"
          alt=""
          aria-hidden
          width={736}
          height={460}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_72%] opacity-45"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-[#0C1017]/90 via-[#0C1017]/80 to-[#0C1017]/95" />
        <div className="relative max-w-[1440px] mx-auto px-4 lg:px-6 py-10">
          <div className="grid lg:grid-cols-5 gap-8">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-3">
                <img src="/scorptec-logo.png" alt="SCORPTEC" className="h-7 w-auto brightness-0 invert" />
                <span className="font-black tracking-[0.2em] text-white text-sm">SCORPTEC</span>
              </div>
              <p className="text-xs leading-relaxed text-white/82 mt-3 max-w-md">Marketplace-first platform for computers, components and IT services in Kenya. Guest checkout, Paystack KES, bulk quotations, live inventory, delivery & collection, warranty.</p>
              <p className="text-[11px] leading-relaxed text-white/65 mt-2">In corporation with C. Levi Company.<br/>SCORPTEC is an association of C. Levi Company.</p>
              <div className="flex flex-wrap gap-2 mt-4 text-[11px]">
                <span className="bg-white/10 border border-white/10 rounded-full px-3 py-1.5 inline-flex items-center gap-1.5"><MapPin size={12}/> Westlands, Nairobi</span>
                <span className="bg-white/10 border border-white/10 rounded-full px-3 py-1.5 inline-flex items-center gap-1.5"><Phone size={12}/> +254 721 113 717</span>
                <span className="bg-white/10 border border-white/10 rounded-full px-3 py-1.5 inline-flex items-center gap-1.5"><Mail size={12}/> info@scorptec.shop</span>
              </div>
              <div className="mt-4">
                <div className="label-mono text-[10px] text-white/65">Follow us</div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {[
                    {name:'Facebook', href:'https://www.facebook.com/profile.php?id=61597143843436', icon:Facebook},
                    {name:'Instagram', href:'https://www.instagram.com/scorptec.comps/', icon:Instagram},
                    {name:'X', href:'https://x.com/SCORPTECCOMP', icon:Twitter},
                    {name:'TikTok', href:'https://www.tiktok.com/@scorptec_comps', icon:Music2},
                    {name:'YouTube', href:'https://www.youtube.com/@scorptec_comps', icon:Youtube},
                    {name:'Reddit', href:'https://www.reddit.com/user/scorptec_comps/', icon:MessagesSquare},
                    {name:'WhatsApp Channel', href:'https://whatsapp.com/channel/0029VbEEHs1GU3BNWP1ze02K', icon:MessageCircle},
                  ].map(s=>(
                    <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" title={s.name} aria-label={s.name} className="w-8 h-8 rounded-full bg-white/10 grid place-items-center text-white/80 hover:bg-white/20 hover:text-white transition"><s.icon size={14}/></a>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-black text-xs tracking-widest text-white">MARKETPLACE</h4>
              <ul className="mt-3 space-y-2 text-xs text-white/88">
                <li><a href="#marketplace" className="hover:text-white">All products</a></li>
                <li><Link to="/computer-finder" className="hover:text-white">Computer Finder (4-step)</Link></li>
                <li><Link to="/components/glossary" className="hover:text-white">Hardware Glossary</Link></li>
                <li><Link to="/compare" className="hover:text-white">Interactive Comparisons</Link></li>
                <li><Link to="/upgrade" className="hover:text-white">Upgrade Guidance</Link></li>
                <li><button onClick={()=>setShowFinder(true)} className="hover:text-white">Product Finder (rules)</button></li>
                <li><button onClick={()=>setShowEducation(true)} className="hover:text-white">Component Education Centre</button></li>
                <li><button onClick={()=>setShowCompare(true)} className="hover:text-white">Product Comparison</button></li>
                <li><button onClick={()=>setShowWishlist(true)} className="hover:text-white">Wishlist</button></li>
                <li><button onClick={()=>setShowQuote(true)} className="hover:text-white">Bulk Quotation & PDF</button></li>
                <li><button onClick={()=>setShowTracking(true)} className="hover:text-white">Guest Order Tracking</button></li>
              </ul>
            </div>
            <div>
              <h4 className="font-black text-xs tracking-widest text-white">SERVICES</h4>
              <ul className="mt-3 space-y-2 text-xs text-white/88">
                <li><a href="#webdesign" className="hover:text-white">Web Design & SEO</a></li>
                <li><a href="#portfolio" className="hover:text-white">Portfolio Design</a></li>
                <li><a href="#itservices" className="hover:text-white">Computer Repairs</a></li>
                <li><a href="#itservices" className="hover:text-white">Maintenance & Troubleshooting</a></li>
                <li><a href="#itservices" className="hover:text-white">Hardware Upgrades</a></li>
                <li><a href="#itservices" className="hover:text-white">Software Support</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-black text-xs tracking-widest text-white">SUPPORT</h4>
              <ul className="mt-3 space-y-2 text-xs text-white/88">
                <li className="flex gap-2"><Truck size={12} className="mt-0.5"/> Delivery & Physical Collection</li>
                <li className="flex gap-2"><ShieldCheck size={12} className="mt-0.5"/> Warranty Management</li>
                <li className="flex gap-2"><Award size={12} className="mt-0.5"/> Paystack • KES payments</li>
                <li className="flex gap-2"><MessageCircle size={12} className="mt-0.5"/> WhatsApp enquiries</li>
                <li className="flex gap-2"><FileText size={12} className="mt-0.5"/> LPO & Institutional quotes</li>
                <li><Link to="/admin" className="hover:text-white inline-flex items-center gap-1">Admin dashboard <ArrowUpRight size={12}/></Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-white/72">
            <span>© {new Date().getFullYear()} SCORPTEC. All rights reserved. • In corporation with C. Levi Company. • No customer login — guest checkout only.</span>
            <span className="flex items-center gap-2">Built marketplace-first • Paystack secured • <span className="bg-white text-[#0C1017] px-2 py-1 rounded-full font-black">KES</span></span>
          </div>
        </div>
      </footer>

      {/* MOBILE FILTER DRAWER */}
      {showFilters && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
          <div className="flex-1 bg-[#12161F]/50 backdrop-blur-sm" onClick={()=>setShowFilters(false)} />
          <div className="w-[88%] max-w-[360px] bg-white h-[100dvh] flex flex-col shadow-xl">
            <div className="sticky top-0 bg-white border-b border-[#E4DED2] p-4 flex items-center justify-between shrink-0">
              <h3 className="font-semibold text-sm text-[#12161F] flex items-center gap-2"><SlidersHorizontal size={16} className="text-[#6F685C]"/> Filters {(fBrands.length+fCond.length+fProc.length+fRam.length+fStor.length+fGfx.length+fAvail.length)>0 && <span className="bg-[#1C2536] text-white text-xs px-2 py-0.5 rounded-full">{fBrands.length+fCond.length+fProc.length+fRam.length+fStor.length+fGfx.length+fAvail.length}</span>}</h3>
              <button onClick={()=>setShowFilters(false)} aria-label="Close" className="w-8 h-8 grid place-items-center rounded-full border border-[#E4DED2] hover:bg-[#F4F0E8]"><X size={16} className="text-[#12161F]"/></button>
            </div>
            <div className="flex-1 overflow-auto p-4 space-y-5">
              <div>
                <h4 className="text-xs font-semibold tracking-wide text-[#12161F] mb-2">Brand</h4>
                <div className="grid grid-cols-2 gap-2">
                  {availableBrands.map(b=>(
                    <label key={b} className={`border rounded-full px-3 py-2.5 text-xs font-medium flex items-center gap-2 cursor-pointer transition min-h-[44px] ${fBrands.includes(b)?'bg-[#1C2536] text-white border-[#1C2536]':'bg-white border-[#E4DED2] text-[#12161F] hover:border-[#A9A296]'}`}>
                      <input type="checkbox" checked={fBrands.includes(b)} onChange={()=>toggleArray(fBrands,setFBrands,b)} className="hidden" /> {b}
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <h4 className="text-xs font-semibold tracking-wide text-[#12161F]">Price (KES)</h4>
                <div className="flex gap-2">
                  <input type="number" value={priceMin} onChange={e=>setPriceMin(Number(e.target.value)||0)} placeholder="Min" className="flex-1 w-0 min-w-0 border border-[#E4DED2] rounded-xl px-3 py-3 text-sm bg-[#F4F0E8] focus:bg-white focus:border-[#1C2536] outline-none min-h-[44px]" />
                  <input type="number" value={priceMax} onChange={e=>setPriceMax(Number(e.target.value)||0)} placeholder="Max" className="flex-1 w-0 min-w-0 border border-[#E4DED2] rounded-xl px-3 py-3 text-sm bg-[#F4F0E8] focus:bg-white focus:border-[#1C2536] outline-none min-h-[44px]" />
                </div>
                <input type="range" min={0} max={500000} step={5000} value={priceMax} onChange={e=>setPriceMax(Number(e.target.value))} className="w-full accent-[#1C2536]" />
                <div className="flex justify-between text-xs text-[#12161F]/80"><span>{formatKES(priceMin)}</span><span>{formatKES(priceMax)}</span></div>
              </div>
              <CategoryFilter selected={selectedCat} subs={selectedSubs} groupCounts={groupCounts} subCounts={subCounts} onGroup={g=>{ setSelectedCat(g); setSelectedSubs([]) }} onSub={s=>toggleArray(selectedSubs,setSelectedSubs,s)} />
              <FilterGroup title="Condition" options={CONDITIONS} selected={fCond} onToggle={v=>toggleArray(fCond,setFCond,v)} />
              {(selectedCat==="All" || ["Laptops","Desktops","Components"].includes(selectedCat)) && (
                <>
                  <FilterGroup title="Processor" options={PROCESSORS} selected={fProc} onToggle={v=>toggleArray(fProc,setFProc,v)} />
                  <FilterGroup title="RAM" options={RAMS} selected={fRam} onToggle={v=>toggleArray(fRam,setFRam,v)} />
                  <FilterGroup title="Storage" options={STORAGES} selected={fStor} onToggle={v=>toggleArray(fStor,setFStor,v)} />
                  <FilterGroup title="Graphics" options={GRAPHICS} selected={fGfx} onToggle={v=>toggleArray(fGfx,setFGfx,v)} />
                </>
              )}
              <FilterGroup title="Availability" options={AVAIL} selected={fAvail} onToggle={v=>toggleArray(fAvail,setFAvail,v)} />
            </div>
            <div className="sticky bottom-0 bg-white border-t border-[#E4DED2] p-3 flex gap-2 shrink-0">
              <button onClick={()=>{
                setFBrands([]); setFCond([]); setFProc([]); setFRam([]); setFStor([]); setFGfx([]); setFAvail([]); setSelectedSubs([]); setPriceMin(0); setPriceMax(500000); setSelectedCat("All");
              }} className="flex-1 border border-[#E4DED2] bg-white rounded-full py-3 text-sm font-medium text-[#12161F] hover:border-[#A9A296] min-h-[44px]">Reset</button>
              <button onClick={()=>setShowFilters(false)} className="flex-1 bg-[#F8920E] hover:bg-[#E07F05] text-[#12161F] rounded-full py-3 text-sm font-medium transition min-h-[44px]">Apply Filters • {displayProducts.length} results</button>
            </div>
          </div>
        </div>
      )}

      {/* CART DRAWER */}
      {showCart && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={()=>setShowCart(false)} />
          <div className="w-full max-w-[480px] bg-white h-full flex flex-col">
            <div className="p-4 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="font-black text-sm flex items-center gap-2"><ShoppingCart size={16}/> Cart — {cartCount} {cartCount===1?'item':'items'} • KES</h3>
              <button onClick={()=>setShowCart(false)} className="p-2 hover:bg-zinc-100 rounded-full"><X size={18}/></button>
            </div>
            <div className="flex-1 overflow-auto p-4 space-y-3">
              {cart.length===0 ? (
                <div className="text-center py-16" role="status">
                  <ShoppingCart className="mx-auto text-zinc-300" size={32}/>
                  <p className="font-bold mt-3">Your cart is empty</p>
                  <p className="text-xs text-zinc-500">Add products from the marketplace.</p>
                  <button onClick={()=>setShowCart(false)} className="mt-4 bg-[#12161F] text-white px-6 py-2 rounded-full text-xs font-medium">Continue Shopping</button>
                </div>
              ) : cart.map(it=>{
                const live = products.find(p=> p.id===it.id)
                const stockChanged = live ? live.stock < it.qty : false
                const priceChanged = live ? live.price !== it.price : false
                return (
                <div key={it.id} className="flex gap-3 border border-[#E4DED2] rounded-2xl p-3 bg-white">
                  <img src={it.image} alt={it.name} loading="lazy" className="w-20 h-20 object-cover rounded-xl bg-[#F4F0E8] border border-[#E4DED2]" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium leading-tight line-clamp-2 text-[#12161F]">{it.name}</div>
                    <div className="text-xs text-[#12161F]/72">{it.brand} • {it.ram} • {it.storage}</div>
                    <div className="font-semibold text-sm mt-1 text-[#12161F]">{formatKES(it.price)} {priceChanged && live && <span className="text-xs text-amber-600 font-normal"> (now {formatKES(live.price)})</span>}</div>
                    {stockChanged && live && <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-full px-2 py-0.5 mt-1 inline-flex">Stock changed: only {live.stock} left</div>}
                    {live && live.stock===0 && <div className="text-xs text-red-600 mt-1">Out of stock — remove or reduce quantity</div>}
                    <div className="flex items-center gap-2 mt-2">
                      <button onClick={()=>setCart(prev=>prev.map(c=>c.id===it.id?{...c,qty:Math.max(1,c.qty-1)}:c))} className="w-7 h-7 rounded-full border border-zinc-200 grid place-items-center"><Minus size={12}/></button>
                      <span className="text-xs font-bold w-6 text-center">{it.qty}</span>
                      <button onClick={()=>setCart(prev=>prev.map(c=>c.id===it.id?{...c,qty:c.qty+1}:c))} className="w-7 h-7 rounded-full border border-zinc-200 grid place-items-center"><Plus size={12}/></button>
                      <button onClick={()=>setCart(prev=>prev.filter(c=>c.id!==it.id))} className="ml-auto text-[11px] text-red-600 font-bold flex items-center gap-1"><Trash2 size={12}/> Remove</button>
                    </div>
                  </div>
                </div>
                )
              })}
              {cart.length>0 && (
                <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
                  <h4 className="font-black text-xs">Delivery & Warranty</h4>
                  <p className="text-[11px] text-zinc-600 mt-1">Delivery KES 1,500 • Collection free (Westlands). Warranty as listed per product. Live stock confirmed at checkout.</p>
                </div>
              )}
            </div>
            {cart.length>0 && (
              <div className="border-t border-zinc-200 p-4 space-y-3 bg-white">
                <div className="flex justify-between text-sm"><span className="text-zinc-600">Subtotal</span><span className="font-black">{formatKES(cartTotal)}</span></div>
                <Link to="/checkout" onClick={()=>setShowCart(false)} className="w-full bg-[#F8920E] hover:bg-[#E07F05] text-[#12161F] rounded-full py-3 text-sm font-medium flex items-center justify-center gap-2"><CreditCard size={16}/> Proceed to single-page checkout</Link>
                <div className="text-center text-xs text-[#6F685C]">Or quick checkout below — guest, no registration</div>
                <CheckoutForm onSubmit={handleCheckout} total={cartTotal} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* WISHLIST DRAWER */}
      {showWishlist && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="flex-1 bg-black/40" onClick={()=>setShowWishlist(false)} />
          <div className="w-full max-w-[420px] bg-white h-full flex flex-col">
            <div className="p-4 border-b flex items-center justify-between"><h3 className="font-black text-sm flex items-center gap-2"><Heart size={16} className="fill-red-500 text-red-500"/> Wishlist • {wishlist.length}</h3><button onClick={()=>setShowWishlist(false)} className="p-2 hover:bg-zinc-100 rounded-full"><X size={18}/></button></div>
            <div className="flex-1 overflow-auto p-4 space-y-3">
              {wishlist.length===0 ? <p className="text-center text-sm text-zinc-500 py-16">No items yet. Tap ♡ on any product.</p> :
                products.filter(p=>wishlist.includes(p.id)).map(p=>(
                  <div key={p.id} className="flex gap-3 border border-zinc-200 rounded-2xl p-3">
                    <img src={p.image} alt={p.name} loading="lazy" decoding="async" className="w-16 h-16 object-cover rounded-xl" />
                    <div className="flex-1">
                      <div className="text-xs font-bold line-clamp-2">{p.name}</div>
                      <div className="text-xs font-black mt-1">{formatKES(p.price)}</div>
                      <div className="flex gap-2 mt-2">
                        <button onClick={()=>addToCart(p)} className="flex-1 bg-[#12161F] text-white rounded-full py-1.5 text-[11px] font-bold">Add to cart</button>
                        <button onClick={()=>toggleWish(p.id)} className="px-3 border border-zinc-200 rounded-full text-[11px] font-bold">Remove</button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* COMPARE — interactive engine + product compare */}
      {showCompare && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] max-w-[1100px] w-full max-h-[90vh] overflow-auto">
            <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
              <h3 className="font-black text-sm flex items-center gap-2"><GitCompare size={16}/> Compare Products • {compare.length}/3</h3>
              <button onClick={()=>setShowCompare(false)} className="p-2 hover:bg-zinc-100 rounded-full"><X size={18}/></button>
            </div>
            <div className="p-4">
              <div className="mb-6">
                <h4 className="font-semibold text-sm mb-2">Interactive Component Comparisons</h4>
                <p className="text-xs text-[#12161F]/80 mb-3">Select configurations to see differences side-by-side with visual bars. More RAM = greater capacity, not guaranteed faster performance. More storage = more space, not necessarily higher speed.</p>
                <ComparisonEngine />
              </div>
              {compare.length===0 ? <p className="text-center py-12 text-sm text-zinc-500">Select up to 3 products to compare specs side-by-side.</p> :
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {products.filter(p=>compare.includes(p.id)).map(p=>(
                    <div key={p.id} className="border border-zinc-200 rounded-2xl overflow-hidden">
                      <img src={p.image} alt={p.name} loading="lazy" decoding="async" className="w-full h-40 object-cover bg-zinc-50" />
                      <div className="p-4">
                        <div className="text-xs font-black line-clamp-2 min-h-[32px]">{p.name}</div>
                        <div className="font-black mt-1">{formatKES(p.price)}</div>
                        <div className="mt-3 space-y-2 text-xs">
                          <CompareRow label="Brand" value={p.brand} />
                          <CompareRow label="Processor" value={p.processor} />
                          <CompareRow label="RAM" value={p.ram} />
                          <CompareRow label="Storage" value={p.storage} />
                          <CompareRow label="Graphics" value={p.graphics} />
                          <CompareRow label="Condition" value={p.condition} />
                          <CompareRow label="Availability" value={p.availability} />
                          <CompareRow label="Warranty" value={`${p.warranty_months} months`} />
                          <CompareRow label="Stock" value={`${p.stock} units`} />
                        </div>
                        <button onClick={()=>addToCart(p)} className="mt-4 w-full bg-[#12161F] text-white rounded-full py-2 text-xs font-bold">Add to Cart</button>
                      </div>
                    </div>
                  ))}
                </div>
              }
              <button onClick={()=>setCompare([])} className="mt-4 text-xs font-bold text-zinc-600 hover:text-zinc-900">Clear comparison</button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK VIEW — accessible, lighter than product detail */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={`Quick view: ${selectedProduct.name}`}>
          <div className="absolute inset-0 bg-[#12161F]/60 backdrop-blur-sm" onClick={()=>setSelectedProduct(null)} />
          <div className="relative bg-white rounded-2xl max-w-[880px] w-full max-h-[92vh] overflow-auto shadow-xl border border-[#E4DED2]" ref={el=>{ if(el){ const onKey=(e:KeyboardEvent)=>{ if(e.key==='Escape') setSelectedProduct(null)}; el.addEventListener('keydown', onKey as any); setTimeout(()=> (el.querySelector('button') as HTMLElement)?.focus(), 50); return ()=> el.removeEventListener('keydown', onKey as any)} }}>
            <div className="sticky top-0 bg-white border-b border-[#E4DED2] p-3 flex items-center justify-between z-10">
              <span className="text-xs font-semibold tracking-wide text-[#12161F]">Quick View • <span className="text-[#6F685C] font-normal">{selectedProduct.category}</span></span>
              <button onClick={()=>setSelectedProduct(null)} aria-label="Close" className="w-8 h-8 grid place-items-center rounded-full border border-[#E4DED2] hover:bg-[#F4F0E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2536]"><X size={16}/></button>
            </div>
            <div className="grid md:grid-cols-2 gap-5 p-5">
              <div>
                <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F4F0E8] border border-[#E4DED2] p-3 flex items-center justify-center">
                  <img src={selectedProduct.image} alt={selectedProduct.name} loading="lazy" decoding="async" className="w-full h-full object-contain" onError={e=>{ (e.target as HTMLImageElement).src='https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=320&q=80' }} />
                </div>
                <div className="flex gap-2 mt-3 overflow-auto pb-1">
                  {[selectedProduct.image, (selectedProduct as any).secondary_image, (selectedProduct as any).images?.[1]].filter(Boolean).slice(0,4).map((img,i)=><img key={i} src={img as string} alt="" loading="lazy" decoding="async" className="w-16 h-16 object-contain rounded-xl border border-[#E4DED2] bg-white p-1 shrink-0" />)}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {selectedProduct.stock>0 ? <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">{selectedProduct.stock>5?`${selectedProduct.stock} in stock`:`Only ${selectedProduct.stock} left`} • Live</span> : <span className="text-xs bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-full">Out of stock — enquiry only</span>}
                  <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${selectedProduct.condition==='Brand New' || selectedProduct.condition==='New' ? 'bg-[#12161F] text-white border-[#12161F]' : selectedProduct.condition.includes('Ex-UK') ? 'bg-[#F4F0E8] text-[#12161F] border-[#E4DED2]' : 'bg-[#1C2536] text-white border-[#1C2536]'}`}>{selectedProduct.condition}{selectedProduct.condition.includes('Ex-UK') && (selectedProduct as any).condition_grade ? ` • Grade ${(selectedProduct as any).condition_grade}` : selectedProduct.condition==='Ex-UK Grade A' ? ' • Grade A' : ''}</span>
                  {(selectedProduct as any).condition_description && <span className="text-xs text-[#12161F]/80">{(selectedProduct as any).condition_description}</span>}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="bg-[#12161F] text-white text-[10px] font-semibold tracking-wide px-2 py-1 rounded-full">{selectedProduct.brand}</span>
                  <span className={`text-[10px] font-medium px-2 py-1 rounded-full border ${selectedProduct.is_featured?'bg-[#1C2536] text-white border-[#1C2536]':'bg-white text-[#12161F]/80 border-[#E4DED2]'}`}>{selectedProduct.is_featured?'Featured':'Catalogue'}</span>
                  <span className={`text-xs px-2 py-1 rounded-full border ${selectedProduct.stock>0?'bg-[#F4F0E8] text-[#12161F] border-[#E4DED2]':'bg-red-50 text-red-700 border-red-200'}`}>{selectedProduct.availability}</span>
                </div>
                <h3 className="font-semibold text-lg leading-tight mt-2 text-[#12161F]">{selectedProduct.name}</h3>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <div className="flex">{Array.from({length:5}).map((_,i)=><Star key={i} size={11} className={i < Math.round(selectedProduct.rating)?"fill-[#12161F] text-[#12161F]":"text-[#E4DED2]"}/>)}</div>
                  <span className="text-xs font-medium">{selectedProduct.rating.toFixed(1)}</span>
                  <span className="text-xs text-[#6F685C]">• SKU {(selectedProduct as any).sku || `SCP-${String(selectedProduct.id).padStart(5,'0')}`}</span>
                </div>
                <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                  <span className="font-semibold text-xl text-[#12161F]">{formatKES(selectedProduct.price)}</span>
                  {selectedProduct.original_price && <span className="text-sm line-through text-[#6F685C]">{formatKES(selectedProduct.original_price)}</span>}
                  {selectedProduct.original_price && <span className="text-xs bg-[#1C2536] text-white px-2 py-1 rounded-full">{Math.round(((selectedProduct.original_price - selectedProduct.price)/selectedProduct.original_price)*100)}% off</span>}
                </div>
                <div className="mt-3 p-2.5 bg-[#F4F0E8] rounded-xl border border-[#E4DED2]">
                  <div className="text-xs font-semibold text-[#12161F] mb-1">Specifications</div>
                  <div className="text-xs text-[#12161F]/88 leading-relaxed">{
                    selectedProduct.category==='Printers' ? `${selectedProduct.processor?.includes('Laser')?'Laser': selectedProduct.processor} • ${selectedProduct.graphics || 'Monochrome'} • Multifunction • ${selectedProduct.storage || 'USB/WiFi'}`
                    : selectedProduct.category==='Photocopiers' ? `${selectedProduct.processor} • ${selectedProduct.graphics || 'Colour'} • ${selectedProduct.storage || 'A3'} • ${selectedProduct.ram || 'Duplex'}`
                    : selectedProduct.category==='Components' ? `${selectedProduct.storage} • ${selectedProduct.ram} • ${selectedProduct.graphics} • ${selectedProduct.processor}`
                    : selectedProduct.category==='Accessories' ? `${selectedProduct.brand} • ${selectedProduct.category} • ${selectedProduct.warranty_months}m warranty`
                    : selectedProduct.category==='Networking' ? `${selectedProduct.processor} • ${selectedProduct.storage || '1Gbps'} • ${selectedProduct.graphics || 'Dual-band'}`
                    : `${selectedProduct.processor} • ${selectedProduct.ram} • ${selectedProduct.storage} • ${selectedProduct.graphics}`
                  }</div>
                  <div className="text-xs text-[#12161F]/72 mt-1">Warranty: {selectedProduct.warranty_months} months • Condition: {(selectedProduct as any).condition_description || selectedProduct.condition}</div>
                </div>
                {/* Variant handling */}
                {(selectedProduct as any).variants && (
                  <div className="mt-3">
                    <div className="text-xs font-semibold text-[#12161F] mb-1">Select configuration</div>
                    <select className="w-full border border-[#E4DED2] rounded-xl px-3 py-2 text-sm bg-white" defaultValue="">
                      <option value="" disabled>Choose option</option>
                      {(selectedProduct as any).variants.map((v:any)=> <option key={v.id} value={v.id}>{v.label} — {formatKES(v.price)}</option>)}
                    </select>
                    <p className="text-xs text-amber-600 mt-1">Required: select configuration before Add to Cart</p>
                  </div>
                )}
                <div className="mt-4 flex items-center gap-3">
                  <span className="text-xs font-medium text-[#12161F]">Qty</span>
                  <div className="flex items-center gap-1 border border-[#E4DED2] rounded-full p-1 bg-white">
                    <button onClick={()=>{ const el=document.getElementById('qv-qty') as HTMLInputElement; if(el && Number(el.value)>1) el.value=String(Number(el.value)-1)}} className="w-7 h-7 grid place-items-center rounded-full hover:bg-[#F4F0E8]"><Minus size={12}/></button>
                    <input id="qv-qty" type="number" min={1} max={selectedProduct.stock} defaultValue={1} className="w-12 text-center text-sm outline-none" />
                    <button onClick={()=>{ const el=document.getElementById('qv-qty') as HTMLInputElement; if(el && Number(el.value)<selectedProduct.stock) el.value=String(Number(el.value)+1)}} className="w-7 h-7 grid place-items-center rounded-full hover:bg-[#F4F0E8]"><Plus size={12}/></button>
                  </div>
                  <span className="text-xs text-[#12161F]/72">{selectedProduct.stock} available</span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <button onClick={async()=>{
                    const qtyEl=document.getElementById('qv-qty') as HTMLInputElement;
                    const qty=qtyEl? Math.max(1, Math.min(Number(qtyEl.value)||1, selectedProduct.stock)) : 1;
                    if((selectedProduct as any).variants && !qtyEl?.value) { alert('Please select configuration'); return; }
                    // Revalidate price/stock server-side
                    try{
                      const r=await fetch(`/api/products?limit=1&q=${encodeURIComponent(selectedProduct.name)}`);
                      const j=await r.json();
                      const live = Array.isArray(j)? j[0] : (j.data?.[0] || selectedProduct);
                      if(live.stock<=0){ alert('Sorry, this product is now out of stock'); return; }
                      if(live.price!==selectedProduct.price){ if(!confirm(`Price updated to ${formatKES(live.price)}. Continue?`)) return; }
                      for(let i=0;i<qty;i++) addToCart(live);
                      setSelectedProduct(null);
                    }catch{ for(let i=0;i<qty;i++) addToCart(selectedProduct); setSelectedProduct(null); }
                  }} disabled={selectedProduct.stock<=0 || selectedProduct.availability==='Out of stock'} className={`col-span-2 rounded-full py-2.5 text-sm font-medium flex items-center justify-center gap-2 ${selectedProduct.stock<=0 || selectedProduct.availability==='Out of stock' ? 'bg-[#E4DED2] text-[#12161F]/65 cursor-not-allowed' : 'bg-[#F8920E] hover:bg-[#E07F05] text-[#12161F]'}`}><ShoppingCart size={14}/> {selectedProduct.stock<=0?'Out of stock':'Add to Cart'}</button>
                  <button onClick={()=>setSelectedProduct(null)} className="bg-white border border-[#E4DED2] hover:bg-[#F4F0E8] text-[#12161F] rounded-full py-2.5 text-sm font-medium">Close</button>
                </div>
                <button onClick={()=>{ setSelectedProduct(null); document.getElementById('marketplace')?.scrollIntoView({behavior:'smooth'}) }} className="mt-2 w-full bg-[#F4F0E8] hover:bg-white border border-[#E4DED2] text-[#12161F] rounded-full py-2 text-sm font-medium">View Full Details</button>
                {selectedProduct.stock<=0 && (
                  <button onClick={()=>whatsappEnquiry(selectedProduct)} className="mt-2 w-full bg-white border border-[#E4DED2] text-[#1C2536] rounded-full py-2.5 text-sm font-medium flex items-center justify-center gap-2"><MessageCircle size={14}/> Enquire on WhatsApp</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BULK QUOTATION MODAL */}
      {showQuote && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] max-w-[720px] w-full max-h-[90vh] overflow-auto">
            <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
              <h3 className="font-black text-sm flex items-center gap-2"><Quote size={16}/> Bulk Quotation • Multi-product • KES • Paystack</h3>
              <button onClick={()=>setShowQuote(false)} className="p-2 hover:bg-zinc-100 rounded-full"><X size={18}/></button>
            </div>
            <div className="p-6">
              {quoteItems.length===0 ? (
                <div className="text-center py-10">
                  <ClipboardList className="mx-auto text-zinc-300" size={32}/>
                  <p className="font-bold mt-3">No products selected</p>
                  <p className="text-xs text-zinc-500">Use “Add to Quotation” on any product card.</p>
                  <button onClick={()=>setShowQuote(false)} className="mt-4 bg-[#12161F] text-white px-6 py-2 rounded-full text-xs font-bold">Browse Products</button>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {products.filter(p=>quoteItems.includes(p.id)).map(p=>(
                      <div key={p.id} className="flex gap-3 border border-zinc-200 rounded-2xl p-3">
                        <img src={p.image} alt={p.name} loading="lazy" decoding="async" className="w-16 h-16 object-cover rounded-xl" />
                        <div className="flex-1">
                          <div className="text-xs font-bold line-clamp-2">{p.name}</div>
                          <div className="text-[11px] text-zinc-500">{p.brand} • {p.condition} • Stock: {p.stock}</div>
                          <div className="font-black text-sm mt-1">{formatKES(p.price)}</div>
                        </div>
                        <button onClick={()=>toggleQuote(p.id)} className="self-start p-2 hover:bg-zinc-100 rounded-full"><Trash2 size={14}/></button>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
                    <div className="flex justify-between text-sm"><span className="text-zinc-600">Estimated total ({quoteItems.length} items)</span><span className="font-black">{formatKES(products.filter(p=>quoteItems.includes(p.id)).reduce((s,p)=>s+p.price,0))}</span></div>
                    <p className="text-[11px] text-zinc-500 mt-1">Final bulk discount applied after review. Includes warranty. Delivery/collection selectable at confirmation.</p>
                  </div>
                  <QuoteForm onGenerate={generateQuotePDF} onWhats={whatsappQuote} onEmail={()=>{
                    const items=products.filter(p=>quoteItems.includes(p.id))
                    const body=encodeURIComponent(`Hello SCORPTEC,%0A%0ARequesting bulk quotation:%0A${items.map(i=>`- ${i.name} (${i.brand}) ${formatKES(i.price)}`).join('%0A')}%0A%0ACompany:%0AContact:%0ADelivery: Delivery / Collection%0A%0APlease advise best price.`)
                    window.open(`mailto:info@scorptec.shop?subject=Bulk Quotation Request&body=${body}`)
                  }} />
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TRACKING MODAL */}
      {showTracking && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] max-w-[480px] w-full">
            <div className="p-4 border-b flex items-center justify-between"><h3 className="font-black text-sm flex items-center gap-2"><Package size={16}/> Guest Order Tracking</h3><button onClick={()=>setShowTracking(false)} className="p-2 hover:bg-zinc-100 rounded-full"><X size={18}/></button></div>
            <div className="p-6">
              <p className="text-xs text-zinc-600">Enter your tracking code (e.g. SCP-ABC123) to check live status. No login required. Works for Paystack & manual orders.</p>
              <div className="flex gap-2 mt-4">
                <input value={trackingCode} onChange={e=>setTrackingCode(e.target.value)} placeholder="SCP-XXXXXX" className="flex-1 border border-zinc-200 rounded-full px-4 py-3 text-sm outline-none focus:border-[#1C2536]" />
                <button onClick={doTracking} disabled={trackingLoading} className="bg-[#12161F] text-white px-6 rounded-full text-sm font-bold disabled:opacity-50">{trackingLoading?"...":"Track"}</button>
              </div>
              {trackingResult && (
                <div className="mt-4 border border-zinc-200 rounded-2xl p-4 bg-zinc-50">
                  <div className="font-black text-sm">{trackingResult.tracking_code} • {trackingResult.status}</div>
                  <div className="text-xs text-zinc-600 mt-1">Customer: {trackingResult.customer_name} • {trackingResult.customer_email}</div>
                  <div className="text-xs mt-2">Total: <b>{formatKES(Number(trackingResult.total))}</b> • {trackingResult.delivery_method} • {trackingResult.payment_status}</div>
                  <div className="mt-2 flex gap-2 text-[11px]"><span className="bg-white border border-zinc-200 rounded-full px-2 py-1">{trackingResult.payment_method}</span><span className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full px-2 py-1">{trackingResult.status}</span></div>
                </div>
              )}
              {!trackingResult && <div className="mt-4 flex gap-2"><span className="text-[11px] bg-zinc-50 border border-zinc-200 rounded-full px-3 py-1.5">Try demo: SCP-DEMO01</span></div>}
            </div>
          </div>
        </div>
      )}

      {/* FINDER MODAL */}
      {showFinder && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] max-w-[640px] w-full overflow-hidden">
            <div className="p-4 border-b flex items-center justify-between"><h3 className="font-black text-sm flex items-center gap-2"><Sparkles size={16} className="text-[#1C2536]"/> Rule-Based Product Finder</h3><button onClick={()=>{setShowFinder(false); setFinderStep(0)}} className="p-2 hover:bg-zinc-100 rounded-full"><X size={18}/></button></div>
            <div className="p-6">
              {finderStep===0 && (
                <div>
                  <h4 className="font-black">What will you use it for?</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                    {[
                      {k:"business",label:"Business & Office",icon:Briefcase,desc:"Excel, Zoom, battery"},
                      {k:"gaming",label:"Gaming & Creative",icon:Zap,desc:"RTX, high RAM"},
                      {k:"student",label:"Student & Home",icon:Monitor,desc:"Light, affordable"},
                    ].map(o=>(
                      <button key={o.k} onClick={()=>{setFinderAnswers({...finderAnswers,usage:o.k}); setFinderStep(1)}} className="border border-zinc-200 rounded-2xl p-4 text-left hover:border-[#1C2536] hover:bg-emerald-50/50 transition">
                        <o.icon size={18} className="text-[#1C2536]"/><div className="font-bold text-sm mt-2">{o.label}</div><div className="text-[11px] text-zinc-500">{o.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {finderStep===1 && (
                <div>
                  <h4 className="font-black">Budget (KES)</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                    {[
                      {k:"under80k",label:"Under 80,000",desc:"Entry laptops"},
                      {k:"80-150k",label:"80k — 150k",desc:"Mid-range"},
                      {k:"150k+",label:"150k+",desc:"Premium / RTX"},
                    ].map(o=>(
                      <button key={o.k} onClick={()=>{setFinderAnswers({...finderAnswers,budget:o.k}); setFinderStep(2)}} className="border border-zinc-200 rounded-2xl p-4 hover:border-[#1C2536] transition"><div className="font-bold text-sm">{o.label}</div><div className="text-[11px] text-zinc-500">{o.desc}</div></button>
                    ))}
                  </div>
                  <button onClick={()=>setFinderStep(0)} className="mt-4 text-xs font-bold text-zinc-600">← Back</button>
                </div>
              )}
              {finderStep===2 && (
                <div>
                  <h4 className="font-black">Portability?</h4>
                  <div className="grid grid-cols-2 gap-3 mt-4">
                    {[
                      {k:"ultraportable",label:"Ultra-portable (≤14\")"},
                      {k:"standard",label:"Standard 15.6\""},
                    ].map(o=>(
                      <button key={o.k} onClick={()=>{setFinderAnswers({...finderAnswers,port:o.k}); setFinderStep(3)}} className="border border-zinc-200 rounded-2xl p-6 font-bold text-sm hover:border-[#1C2536]">{o.label}</button>
                    ))}
                  </div>
                  <button onClick={()=>setFinderStep(1)} className="mt-4 text-xs font-bold text-zinc-600">← Back</button>
                </div>
              )}
              {finderStep===3 && (
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-black">Recommended for you</h4>
                    <button onClick={()=>setFinderStep(0)} className="text-xs font-bold border border-zinc-200 rounded-full px-3 py-1.5">Restart</button>
                  </div>
                  <div className="grid gap-3 mt-4">
                    {finderRecommendations.length===0 ? <p className="text-sm text-zinc-500">No exact match — try relaxing budget.</p> :
                      finderRecommendations.map(p=>(
                        <div key={p.id} className="flex gap-3 border border-zinc-200 rounded-2xl p-3">
                          <img src={p.image} alt={p.name} loading="lazy" decoding="async" className="w-20 h-20 object-cover rounded-xl" />
                          <div className="flex-1">
                            <div className="text-sm font-black leading-tight">{p.name}</div>
                            <div className="text-xs text-zinc-500">{p.processor} • {p.ram} • {p.graphics}</div>
                            <div className="font-black mt-1">{formatKES(p.price)}</div>
                          </div>
                          <button onClick={()=>{addToCart(p); setShowFinder(false); setFinderStep(0)}} className="self-center bg-[#12161F] text-white px-4 py-2 rounded-full text-xs font-bold">Add to Cart</button>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* EDUCATION CENTRE */}
      {showEducation && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] max-w-[900px] w-full max-h-[90vh] overflow-auto">
            <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between"><h3 className="font-black text-sm flex items-center gap-2"><Info size={16} className="text-[#1C2536]"/> Component Education Centre</h3><button onClick={()=>setShowEducation(false)} className="p-2 hover:bg-zinc-100 rounded-full"><X size={18}/></button></div>
            <div className="p-6 grid md:grid-cols-3 gap-4">
              {(articles.length?articles:[
                {id:1,title:"SSD vs HDD: Which should you buy in 2026?",category:"Storage",excerpt:"NVMe SSDs are 10× faster. When HDD still makes sense.",content:"...",image:"https://images.unsplash.com/photo-1591488320449-011701bb6704?w=600&q=80",read_time:"4 min"},
                {id:2,title:"How much RAM do you really need?",category:"Memory",excerpt:"8GB vs 16GB vs 32GB — real workloads compared.",content:"...",image:"https://images.unsplash.com/photo-1555617117-2412cc290af6?w=600&q=80",read_time:"3 min"},
                {id:3,title:"Integrated vs RTX Graphics explained",category:"Graphics",excerpt:"Battery vs performance — pick with confidence.",content:"...",image:"https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=600&q=80",read_time:"5 min"},
                {id:4,title:"Refurbished vs New: warranty myths",category:"Buying Guide",excerpt:"What refurbished really means at SCORPTEC.",content:"...",image:"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600&q=80",read_time:"3 min"},
                {id:5,title:"CPU Guide: i5 vs i7 vs Ryzen 7",category:"Processor",excerpt:"Cores, threads and real battery life.",content:"...",image:"https://images.unsplash.com/photo-1555617117-2412cc290af6?w=600&q=80",read_time:"4 min"},
                {id:6,title:"Warranty & returns: what’s covered",category:"Support",excerpt:"Understand your SCORPTEC warranty end-to-end.",content:"...",image:"https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&q=80",read_time:"2 min"},
              ] as any).map((a:Article)=>(
                <div key={a.id} className="border border-zinc-200 rounded-2xl overflow-hidden">
                  <img src={a.image} alt={a.title} loading="lazy" decoding="async" className="w-full h-32 object-cover" />
                  <div className="p-4">
                    <span className="text-[10px] font-black tracking-widest bg-zinc-900 text-white px-2 py-1 rounded-full">{a.category.toUpperCase()}</span>
                    <h4 className="font-black text-sm leading-tight mt-2">{a.title}</h4>
                    <p className="text-xs text-zinc-600 mt-1 line-clamp-2">{a.excerpt}</p>
                    <div className="text-[11px] text-zinc-500 mt-3 flex items-center gap-2"><Eye size={12}/> {a.read_time} • SCORPTEC Guide</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ENQUIRY MODAL */}
      {showEnquiry && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] max-w-[480px] w-full">
            <div className="p-4 border-b flex items-center justify-between"><h3 className="font-black text-sm">{showEnquiry==="web"?"Request Web Design & SEO":showEnquiry==="it"?(enquiryService || "Request IT Service"):"Request Portfolio Design"}</h3><button onClick={()=>{setShowEnquiry(null);setEnquiryService(null)}} className="p-2 hover:bg-zinc-100 rounded-full"><X size={18}/></button></div>
            <EnquiryForm type={showEnquiry} service={enquiryService} onSubmit={submitEnquiry} />
          </div>
        </div>
      )}

      {/* COMPARISON FLOATING BAR */}
      {compare.length>0 && !showCompare && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 bg-[#12161F] text-white rounded-full px-4 py-2 flex items-center gap-3 shadow-xl border border-white/10">
          <span className="text-xs font-bold hidden sm:inline">{compare.length} selected to compare</span>
          <span className="text-xs font-bold sm:hidden">{compare.length} to compare</span>
          <button onClick={()=>setShowCompare(true)} className="bg-white text-[#12161F] px-4 py-1.5 rounded-full text-xs font-black">Compare</button>
          <button onClick={()=>setCompare([])} className="p-1.5 hover:bg-white/10 rounded-full"><X size={14}/></button>
        </div>
      )}
      {/* BULK QUOTE FLOATING when items */}
      {quoteItems.length>0 && !showQuote && (
        <div className="fixed bottom-4 right-4 z-30 hidden lg:flex bg-[#1C2536] text-white rounded-full px-4 py-2 items-center gap-3 shadow-xl">
          <span className="text-xs font-bold">{quoteItems.length} in quotation</span>
          <button onClick={()=>setShowQuote(true)} className="bg-white text-[#1C2536] px-4 py-1.5 rounded-full text-xs font-black">View Quote</button>
        </div>
      )}
    </div>
  )
}

// Helpers
// Category tree: group row with a live product count, plus its subcategories.
// A product can sit in several subcategories, so sub boxes are multi-select.
function CategoryFilter({selected, subs, groupCounts, subCounts, onGroup, onSub}:{selected:string; subs:string[]; groupCounts:Record<string,number>; subCounts:Record<string,number>; onGroup:(g:string)=>void; onSub:(s:string)=>void}){
  const [openOverride,setOpenOverride]=useState<string|null>(null)
  const openGroup = openOverride ?? (selected!=="All"? selected : null)
  return (
    <div className="border-b border-[#E4DED2]/60 pb-4">
      <h4 className="text-xs font-semibold tracking-wide text-[#12161F] mb-2">Category</h4>
      <div className="space-y-0.5">
        {TAXONOMY.map(g=>{
          const isOpen = openGroup===g.name
          const active = selected===g.name
          return (
            <div key={g.slug}>
              <div className="flex items-center gap-1">
                <button onClick={()=>onGroup(active?"All":g.name)} aria-pressed={active} className={`flex-1 min-w-0 flex items-center gap-1.5 text-left text-xs rounded-lg px-2 py-1.5 transition ${active? 'bg-[#1C2536] text-white' : 'text-[#12161F]/80 hover:bg-[#F4F0E8] hover:text-[#12161F]'}`}>
                  <span className="truncate">{g.name}</span>
                  <span className={`ml-auto tabular-nums text-[10px] ${active? 'text-white/82':'text-[#6F685C]'}`}>{groupCounts[g.name]||0}</span>
                </button>
                <button onClick={()=>setOpenOverride(isOpen? null : g.name)} aria-label={isOpen? `Hide ${g.name}` : `Show ${g.name}`} aria-expanded={isOpen} className="w-6 h-6 grid place-items-center rounded-md text-[#6F685C] hover:bg-[#F4F0E8] shrink-0">
                  <ChevronDown size={12} className={isOpen? 'rotate-180 transition-transform':'transition-transform'} />
                </button>
              </div>
              {isOpen && (
                <div className="mt-1 ml-2 pl-2 border-l border-[#E4DED2] space-y-0.5">
                  {g.subs.map(s=>(
                    <label key={s.slug} className="flex items-center gap-2 text-[11px] cursor-pointer rounded-md px-1.5 py-1 text-[#12161F]/90 hover:bg-[#F4F0E8]">
                      <input type="checkbox" checked={subs.includes(s.name)} onChange={()=>onSub(s.name)} className="rounded-[3px] border-[#A9A296] text-[#1C2536] focus:ring-[#1C2536] focus:ring-1 w-3 h-3" />
                      <span className="flex-1 leading-tight">{s.name}</span>
                      <span className="tabular-nums text-[#6F685C]">{subCounts[s.name]||0}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function FilterGroup({title,options,selected,onToggle}:{title:string; options:string[]; selected:string[]; onToggle:(v:string)=>void}){
  const [open,setOpen]=useState(true)
  return (
    <div className="border-b border-[#E4DED2]/60 pb-4 last:border-0 last:pb-0">
      <button onClick={()=>setOpen(!open)} className="w-full flex items-center justify-between py-1 text-left">
        <h4 className="text-xs font-semibold tracking-wide text-[#12161F]">{title}</h4>
        <span className="flex items-center gap-1.5 text-xs text-[#12161F]/72"><span className="text-[11px]">{selected.length>0 && `(${selected.length})`}</span><ChevronDown size={12} className={`transition ${open?'rotate-180':''}`} /></span>
      </button>
      {open && (
        <div className="mt-2 space-y-1.5 max-h-40 overflow-auto pr-1">
          {options.map(o=>(
            <label key={o} className="flex items-center gap-2 text-xs cursor-pointer text-[#12161F]/90 hover:text-[#12161F]">
              <input type="checkbox" checked={selected.includes(o)} onChange={()=>onToggle(o)} className="rounded-[4px] border-[#A9A296] text-[#1C2536] focus:ring-[#1C2536] focus:ring-1 w-3.5 h-3.5" /> {o}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
function ProductCard({p,view,priority,wishlist,compare,quoteItems,onWish,onCompare,onQuote,onAdd,onWhats,onView}:{p:Product; view:string; priority?:boolean; wishlist:number[]; compare:number[]; quoteItems:number[]; onWish:(id:number)=>void; onCompare:(id:number)=>void; onQuote:(id:number)=>void; onAdd:(p:Product)=>void; onWhats:(p:Product)=>void; onView:(p:Product)=>void}){
  const discount = p.original_price ? Math.round(((p.original_price - p.price)/p.original_price)*100) : 0
  if(view==='list'){
    return (
      <div className="bg-white rounded-2xl border border-[#E4DED2] p-3.5 flex gap-3 hover:border-[#A9A296] hover:shadow-sm transition">
        <Link to={`/product/${slugify(p.name+'-'+p.id)}`} className="w-24 h-24 lg:w-28 lg:h-28 shrink-0 rounded-xl overflow-hidden bg-[#F4F0E8] border border-[#E4DED2] p-1.5 flex items-center justify-center"><img src={p.image} alt={p.name} loading="lazy" decoding="async" sizes="112px" onError={e=>{ (e.target as HTMLImageElement).src='https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=320&q=80' }} className="w-full h-full object-contain" style={{aspectRatio:'1/1'}} /></Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <Link to={`/product/${slugify(p.name+'-'+p.id)}`} className="text-left font-medium text-[15px] leading-tight line-clamp-2 hover:text-[#1C2536] text-[#12161F] block">{p.name}</Link>
            <button onClick={()=>onWish(p.id)} className={`p-1.5 rounded-full border shrink-0 transition ${wishlist.includes(p.id)?'bg-[#F4F0E8] border-[#1C2536] text-[#1C2536]':'bg-white border-[#E4DED2] text-[#6F685C] hover:border-[#A9A296] hover:text-[#12161F]'}`}><Heart size={13} className={wishlist.includes(p.id)?"fill-[#1C2536]":""}/></button>
          </div>
          <div className="text-xs text-[#12161F]/72 mt-0.5 truncate">{
            p.category==='Printers' ? `${p.processor?.includes('Laser')?'Laser':'Inkjet'} • ${p.graphics?.includes('Mono')?'Monochrome':'Colour'} • Multifunction` : p.category==='Photocopiers' ? `${p.graphics?.includes('Color')?'Colour':'Mono'} • ${p.storage || 'A3'} • Duplex` : p.category==='Components' ? `${p.storage || p.processor} • ${p.ram} • ${p.graphics}` : p.category==='Accessories' ? `${p.brand} • ${p.warranty_months}m warranty` : p.category==='Networking' ? `${p.processor} • ${p.storage}` : `${p.brand} • ${p.processor} • ${p.ram} • ${p.storage}`
          }</div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${p.stock>5?'bg-[#F4F0E8] text-[#1C2536] border-[#E4DED2]': p.stock>0?'bg-amber-50 text-amber-700 border-amber-200':'bg-red-50 text-red-700 border-red-200'}`}>{p.stock>0? (p.stock>5?`${p.stock} in stock`:`Only ${p.stock} left`):'Out of stock'}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${p.condition==='Brand New' || p.condition==='New' ? 'bg-[#12161F] text-white border-[#12161F]' : p.condition==='Ex-UK' || p.condition==='Ex-Display' ? 'bg-[#F4F0E8] text-[#12161F] border-[#E4DED2]' : 'bg-[#1C2536] text-white border-[#1C2536]'}`}>{p.condition==='New'?'Brand New': p.condition==='Ex-Display'?'Ex-UK': p.condition}</span>
          </div>
          <div className="flex items-end justify-between mt-2.5 gap-2">
            <div>
              <div className="font-semibold text-sm text-[#12161F]">{
                (p as any).variants && (p as any).variants.length>1
                  ? `From ${formatKES(Math.min(...(p as any).variants.map((v:any)=>v.price)))}`
                  : <>{formatKES(p.price)} {discount>0 && <span className="ml-1.5 text-xs bg-[#1C2536] text-white px-1.5 py-0.5 rounded-full font-medium">-{discount}%</span>}</>
              }</div>
              {(p as any).variants && (p as any).variants.length>1 ? <div className="text-xs text-[#6F685C]">Configuration affects price</div> : p.original_price && <div className="text-xs line-through text-[#6F685C]">{formatKES(p.original_price)}</div>}
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={()=>onCompare(p.id)} className={`w-8 h-8 rounded-full border grid place-items-center transition ${compare.includes(p.id)?'bg-[#12161F] text-white border-[#12161F]':'bg-white border-[#E4DED2] text-[#6F685C] hover:border-[#A9A296] hover:text-[#12161F]'}`}><GitCompare size={13}/></button>
              <button onClick={()=>onWhats(p)} className="w-8 h-8 rounded-full bg-white border border-[#E4DED2] text-[#1C2536] grid place-items-center hover:bg-[#F4F0E8] transition"><MessageCircle size={13}/></button>
              <button onClick={()=>{ if((p as any).variants) onView(p); else onAdd(p) }} disabled={p.stock<=0 || p.availability==='Out of stock'} className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${p.stock<=0 || p.availability==='Out of stock' ? 'bg-[#E4DED2] text-[#12161F]/65 cursor-not-allowed' : 'bg-[#F8920E] hover:bg-[#E07F05] text-[#12161F]'}`}>{p.stock<=0 || p.availability==='Out of stock' ? 'Out of stock' : (p as any).variants ? 'Configure' : 'Add'}</button>
            </div>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="group bg-white rounded-2xl border border-[#E4DED2] overflow-hidden hover:border-[#A9A296] hover:shadow-sm transition flex flex-col">
      <Link to={`/product/${slugify(p.name+'-'+p.id)}`} className="relative block bg-[#F4F0E8] p-3 w-full text-left">
        <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white border border-[#E4DED2] p-2 flex items-center justify-center relative group/image">
          <img src={p.image} alt={p.name} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"auto"} decoding="async" sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw" onError={e=>{ (e.target as HTMLImageElement).src='https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=320&q=80' }} className={`w-full h-full object-contain transition duration-300 motion-reduce:transition-none ${(p as any).secondary_image || (p as any).images?.[1] ? 'group-hover/image:opacity-0' : 'group-hover:scale-[1.03]'}`} style={{aspectRatio:'4/3'}} />
          {((p as any).secondary_image || (p as any).images?.[1]) && (
            <img src={(p as any).secondary_image || (p as any).images?.[1]} alt="" loading="lazy" className="absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] object-contain opacity-0 group-hover/image:opacity-100 transition duration-300" onError={e=> (e.target as HTMLImageElement).style.display='none'} />
          )}
          <button onClick={(e)=>{e.preventDefault(); e.stopPropagation(); onView(p)}} className="hidden lg:inline-flex absolute bottom-1.5 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur border border-[#E4DED2] text-[#12161F] text-xs font-medium px-3 py-1 rounded-full shadow-sm opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition duration-200 hover:border-[#A9A296] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2536]">Quick view</button>
        </div>
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1">
          {p.is_featured && <span className="bg-[#12161F] text-white text-[10px] font-semibold tracking-wide px-2 py-1 rounded-full">FEATURED</span>}
          {discount>0 && <span className="bg-[#1C2536] text-white text-[10px] font-semibold px-2 py-1 rounded-full">-{discount}%</span>}
        </div>
        <div className="absolute top-3 right-3 flex gap-1">
          <button onClick={(e)=>{e.preventDefault(); e.stopPropagation(); onWish(p.id)}} className={`w-7 h-7 rounded-full grid place-items-center border shadow-sm transition ${wishlist.includes(p.id)?'bg-white border-[#1C2536] text-[#1C2536]':'bg-white/95 backdrop-blur border-[#E4DED2] text-[#6F685C] hover:text-[#1C2536] hover:border-[#A9A296]'}`}><Heart size={12} className={wishlist.includes(p.id)?"fill-[#1C2536]":""}/></button>
          <button onClick={(e)=>{e.preventDefault(); e.stopPropagation(); onCompare(p.id)}} className={`w-7 h-7 rounded-full grid place-items-center border shadow-sm transition ${compare.includes(p.id)?'bg-[#12161F] text-white border-[#12161F]':'bg-white/95 backdrop-blur border-[#E4DED2] text-[#6F685C] hover:text-[#12161F] hover:border-[#A9A296]'}`}><GitCompare size={11}/></button>
        </div>
        <div className="absolute bottom-3 left-3 right-3 flex justify-between items-center">
          <span className={`text-[10px] font-medium px-2 py-1 rounded-full border backdrop-blur bg-white/95 ${p.stock>5?'text-[#12161F] border-[#E4DED2]': p.stock>0?'text-amber-700 border-amber-200 bg-amber-50/95':'text-red-700 border-red-200 bg-red-50/95'}`}>{p.stock>0? (p.stock>5?`${p.stock} in stock`:`Only ${p.stock} left`) :'Out of stock'}</span>
          <span className={`text-[10px] font-medium backdrop-blur border px-2 py-1 rounded-full ${p.condition==='Brand New' || p.condition==='New' ? 'bg-[#12161F] text-white border-[#12161F]' : p.condition==='Ex-UK' || p.condition==='Ex-Display' ? 'bg-[#F4F0E8] text-[#12161F] border-[#E4DED2]' : 'bg-[#1C2536] text-white border-[#1C2536]'}`}>{p.condition==='New'?'Brand New': p.condition==='Ex-Display'?'Ex-UK': p.condition}</span>
        </div>
      </Link>
      <div className="p-4 flex flex-col flex-1">
        <div className="text-[10px] font-medium tracking-wide text-[#6F685C]">{p.brand} • {p.category.toUpperCase()}</div>
        <Link to={`/product/${slugify(p.name+'-'+p.id)}`} className="text-left font-medium text-[15.5px] leading-tight line-clamp-2 mt-1.5 hover:text-[#1C2536] text-[#12161F] min-h-[40px] block">{p.name}</Link>
        <div className="text-xs text-[#12161F]/72 line-clamp-1 mt-1">{
          p.category==='Printers' ? `${p.processor?.includes('Laser')?'Laser': p.processor?.includes('Inkjet')?'Inkjet':'Laser'} • ${p.graphics?.includes('Mono')? 'Monochrome' : p.graphics?.includes('Color')?'Colour':'Monochrome'} • ${p.storage?.includes('Multi')? 'Multifunction' : 'Multifunction'} • ${p.ram?.includes('WiFi')?'WiFi':'USB'}`
          : p.category==='Photocopiers' ? `${p.processor?.includes('A3')?'A3':'A4'} • ${p.graphics?.includes('Color')?'Colour':'Mono'} • ${p.storage?.includes('Duplex')?'Duplex':'Multifunction'} • ${p.ram || '30ppm'}`
          : p.category==='Components' ? `${p.storage?.split(' ')[0] || p.processor} • ${p.ram} • ${p.graphics} • ${p.storage?.includes('NVMe')?'NVMe':'SATA'}`
          : p.category==='Accessories' ? `${p.category} • ${p.brand} • ${p.availability} • ${p.warranty_months}m warranty`
          : p.category==='Networking' ? `${p.processor?.includes('WiFi')? 'WiFi 6' : p.processor} • ${p.storage || '1Gbps'} • ${p.graphics || 'Dual-band'} • ${p.ram}`
          : `${p.processor} • ${p.ram} • ${p.storage}${p.graphics && p.graphics!=='Integrated' ? ` • ${p.graphics}` : ''}`
        }</div>
        <div className="flex items-center gap-1 mt-2">
          <div className="flex">{Array.from({length:5}).map((_,i)=><Star key={i} size={10} className={i<Math.round(p.rating)?"fill-[#12161F] text-[#12161F]":"text-[#E4DED2]"}/>)}</div>
          <span className="text-xs font-medium text-[#12161F]">{p.rating.toFixed(1)}</span>
          <span className="text-xs text-[#6F685C]">• {p.availability}</span>
        </div>
        <div className="mt-3 pt-3 border-t border-[#E4DED2]/60">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-semibold text-sm text-[#12161F]">{
              (p as any).variants && (p as any).variants.length>1
                ? `From ${formatKES(Math.min(...(p as any).variants.map((v:any)=>v.price)))}`
                : formatKES(p.price)
            }</span>
            {(p as any).variants && (p as any).variants.length>1 && <span className="text-xs text-[#6F685C]">— configuration affects price</span>}
            {discount>0 && !(p as any).variants && <span className="text-xs line-through text-[#6F685C]">{formatKES(p.original_price!)}</span>}
            {discount>0 && !(p as any).variants && <span className="text-[10px] font-medium bg-[#1C2536] text-white px-1.5 py-0.5 rounded-full">Save {formatKES((p.original_price! - p.price))}</span>}
          </div>
          <div className="text-xs text-[#12161F]/72 flex items-center gap-1.5 mt-1 flex-wrap">
            <span className="inline-flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>{p.warranty_months}m warranty</span>
            <span className="text-[#E4DED2]">•</span>
            <span className="font-mono text-[11px]">{(p as any).sku || `SCP-${String(p.id).padStart(5,'0')}`}</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium ${p.stock>0?'bg-emerald-50 text-emerald-700 border-emerald-200':'bg-red-50 text-red-700 border-red-200'}`}>{p.stock>0? `${p.stock} in stock` : 'Out of stock'}</span>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          <button onClick={()=>{ if((p as any).variants && (p as any).variants.length>0){ onView(p); } else { onAdd(p) } }} disabled={p.stock<=0 || p.availability==='Out of stock'} className={`col-span-2 rounded-full py-2 text-xs font-medium transition flex items-center justify-center gap-1.5 ${p.stock<=0 || p.availability==='Out of stock' ? 'bg-[#E4DED2] text-[#12161F]/65 cursor-not-allowed' : 'bg-[#F8920E] hover:bg-[#E07F05] text-[#12161F]'}`}><ShoppingCart size={12}/> {p.stock<=0 || p.availability==='Out of stock' ? 'Out of stock' : (p as any).variants ? 'Configure' : 'Add to bag'}</button>
          <button onClick={()=>onWhats(p)} aria-label={`Enquire about ${p.name} on WhatsApp`} className="bg-white border border-[#E4DED2] hover:border-[#A9A296] hover:bg-[#F4F0E8] text-[#1C2536] rounded-full py-2 flex items-center justify-center transition"><MessageCircle size={13}/></button>
        </div>
        <button onClick={()=>onQuote(p.id)} className={`mt-1.5 w-full rounded-full py-1.5 text-xs font-medium border flex items-center justify-center gap-1 transition ${quoteItems.includes(p.id)?'bg-[#F4F0E8] border-[#1C2536] text-[#1C2536]':'bg-white border-[#E4DED2] text-[#12161F]/88 hover:border-[#A9A296] hover:text-[#12161F] hover:bg-[#F4F0E8]'}`}>{quoteItems.includes(p.id)? <><Check size={11}/> In quote</> : <><ClipboardList size={11}/> Add to quote</>}</button>
      </div>
    </div>
  )
}

function CompareRow({label,value}:{label:string; value:string}){
  return <div className="flex justify-between border-b border-zinc-100 py-1.5"><span className="text-zinc-500">{label}</span><span className="font-bold text-zinc-900">{value}</span></div>
}
function Spec({label,value}:{label:string; value:string}){
  return <div className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2"><div className="text-[10px] font-black tracking-widest text-zinc-500">{label.toUpperCase()}</div><div className="text-xs font-bold">{value}</div></div>
}
function CheckoutForm({onSubmit,total}:{onSubmit:(d:any)=>void; total:number}){
  const [form,setForm]=useState({name:"",email:"",phone:"",address:"",delivery:"delivery",payment:"paystack"})
  const [loading,setLoading]=useState(false)
  return (
    <form onSubmit={async(e)=>{
      e.preventDefault()
      if(!form.name || !form.email || !form.phone){ alert("Fill name, email, phone"); return }
      setLoading(true); await onSubmit(form); setLoading(false)
    }} className="space-y-2">
      <div className="grid grid-cols-1 gap-2">
        <input required placeholder="Full name *" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-2.5 text-xs outline-none focus:border-[#1C2536]" />
        <div className="grid grid-cols-2 gap-2">
          <input required type="email" placeholder="Email *" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-2.5 text-xs outline-none focus:border-[#1C2536]" />
          <input required placeholder="Phone (WhatsApp) *" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-2.5 text-xs outline-none focus:border-[#1C2536]" />
        </div>
        <input placeholder="Delivery address / collection note" value={form.address} onChange={e=>setForm({...form,address:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-2.5 text-xs outline-none focus:border-[#1C2536]" />
        <div className="grid grid-cols-2 gap-2">
          <select value={form.delivery} onChange={e=>setForm({...form,delivery:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-2.5 text-xs bg-white">
            <option value="delivery">Delivery — KES 1,500</option>
            <option value="collection">Collection — Free (Westlands)</option>
          </select>
          <select value={form.payment} onChange={e=>setForm({...form,payment:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-2.5 text-xs bg-white">
            <option value="paystack">Paystack (KES)</option>
            <option value="cod">Cash on Delivery</option>
            <option value="bank">Bank / LPO</option>
          </select>
        </div>
      </div>
      <button type="submit" disabled={loading} className="w-full bg-[#1C2536] hover:bg-[#1C2536] text-white rounded-full py-3 text-sm font-black disabled:opacity-50 flex items-center justify-center gap-2">
        {loading?"Processing...": <><ShieldCheck size={16}/> Pay {formatKES(total + (form.delivery==="delivery"?1500:0))} • {form.payment==="paystack"?"Paystack":"Guest Checkout"}</>}
      </button>
      <p className="text-[11px] text-zinc-500 text-center">Guest checkout — no registration needed • Paystack secured • KES • Warranty included</p>
    </form>
  )
}
function QuoteForm({onGenerate,onWhats,onEmail}:{onGenerate:()=>void; onWhats:()=>void; onEmail:()=>void}){
  const [f,setF]=useState({name:"",email:"",phone:"",company:"",notes:""})
  const [sent,setSent]=useState(false)
  const submit=async(e:any)=>{
    e.preventDefault()
    await fetch('/api/quotations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customer_name:f.name,customer_email:f.email,customer_phone:f.phone,company:f.company,notes:f.notes,items:[],total:0,status:"New",delivery_method:"To be confirmed"})})
    setSent(true)
    setTimeout(()=>setSent(false),3000)
  }
  return (
    <div className="mt-6 border-t border-zinc-200 pt-4">
      <h4 className="font-black text-xs">Send quotation request</h4>
      <form onSubmit={submit} className="grid gap-2 mt-3">
        <div className="grid grid-cols-2 gap-2">
          <input required placeholder="Name *" value={f.name} onChange={e=>setF({...f,name:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-2.5 text-xs" />
          <input required placeholder="Company" value={f.company} onChange={e=>setF({...f,company:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-2.5 text-xs" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input required type="email" placeholder="Business email *" value={f.email} onChange={e=>setF({...f,email:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-2.5 text-xs" />
          <input required placeholder="Phone *" value={f.phone} onChange={e=>setF({...f,phone:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-2.5 text-xs" />
        </div>
        <textarea placeholder="Notes (delivery, LPO, deadline)" value={f.notes} onChange={e=>setF({...f,notes:e.target.value})} className="border border-zinc-200 rounded-2xl px-4 py-3 text-xs min-h-[60px]" />
        <div className="grid grid-cols-3 gap-2">
          <button type="button" onClick={onGenerate} className="border border-zinc-200 bg-white rounded-full py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1"><Download size={12}/> PDF</button>
          <button type="button" onClick={onWhats} className="bg-[#25D366] text-white rounded-full py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1"><MessageCircle size={12}/> WhatsApp</button>
          <button type="button" onClick={onEmail} className="bg-[#12161F] text-white rounded-full py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1"><Mail size={12}/> Email</button>
        </div>
        <button type="submit" className="w-full bg-[#1C2536] text-white rounded-full py-3 text-xs font-black mt-1">{sent?"Request Sent ✓":"Submit Quotation Request"}</button>
        <p className="text-[11px] text-zinc-500 text-center">Business email notification + WhatsApp message sent on submit. PDF valid 7 days.</p>
      </form>
    </div>
  )
}
function EnquiryForm({type,service,onSubmit}:{type:string; service?:string|null; onSubmit:(d:any)=>void}){
  const [f,setF]=useState({name:"",email:"",phone:"",message:""})
  return (
    <form onSubmit={(e)=>{e.preventDefault(); onSubmit(f)}} className="p-6 space-y-3">
      {service
        ? <div className="flex items-center gap-2 rounded-full border border-[#F8920E]/40 bg-[#F8920E]/10 px-3 py-1.5 text-[11px] font-semibold text-[#8A5103]"><Wrench size={12}/> Service: {service}</div>
        : null}
      <p className="text-xs text-zinc-600">Tell us about your project. Response within 2 hours (business hours). {type==="web"?"Web + SEO":type==="it"?"IT services":"Portfolio"} • KES • Paystack.</p>
      <input required placeholder="Your name *" value={f.name} onChange={e=>setF({...f,name:e.target.value})} className="w-full border border-zinc-200 rounded-full px-4 py-3 text-sm outline-none focus:border-[#1C2536]" />
      <div className="grid grid-cols-2 gap-3">
        <input required type="email" placeholder="Email *" value={f.email} onChange={e=>setF({...f,email:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-3 text-sm outline-none focus:border-[#1C2536]" />
        <input required placeholder="Phone *" value={f.phone} onChange={e=>setF({...f,phone:e.target.value})} className="border border-zinc-200 rounded-full px-4 py-3 text-sm outline-none focus:border-[#1C2536]" />
      </div>
      <textarea required placeholder={service?`Describe the problem or the work you need for ${service.toLowerCase()}...`:type==="web"?"Describe your website, pages, features, budget...":type==="it"?"Describe the device, the fault and your location...":"Describe your portfolio — profession, samples, style..."} value={f.message} onChange={e=>setF({...f,message:e.target.value})} className="w-full border border-zinc-200 rounded-2xl px-4 py-3 text-sm min-h-[100px] outline-none focus:border-[#1C2536]" />
      <button type="submit" className="w-full bg-[#12161F] text-white rounded-full py-3 text-sm font-black inline-flex items-center justify-center gap-2"><Send size={16}/> Send Request</button>
      <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 text-[11px] text-zinc-600">
        <div className="font-bold text-zinc-700">Prefer to talk now?</div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
          <a href={`https://wa.me/${contactFor(type).whatsapp}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1C2536] underline">WhatsApp {contactFor(type).whatsappDisplay}</a>
          <a href={`mailto:${contactFor(type).email}`} className="font-semibold text-[#1C2536] underline">{contactFor(type).email}</a>
        </div>
      </div>
      <p className="text-[11px] text-zinc-500 text-center">We’ll reply via email + WhatsApp • No spam</p>
    </form>
  )
}

// Shop wrapper reusing Section 01 marketplace infrastructure — breadcrumbs + catalogue heading + collection nav reuse same filter/search
function ShopPage(){
  const { category } = useParams() as { category?: string }
  const raw = category ? decodeURIComponent(category) : ''
  const key = raw.toLowerCase()
  // Accept a top-level slug (/shop/computers-systems) or a subcategory slug
  // (/shop/computers-systems-laptops). Old name slugs still work.
  const groupHit = key ? groupBySlug(key) : undefined
  const subHit = key ? subBySlug(key) : null
  const legacy = raw.split('-').map(w=> w.charAt(0).toUpperCase()+w.slice(1).toLowerCase()).join(' ')
  const displayCat = groupHit?.name || subHit?.group.name || (CATEGORIES.includes(legacy) ? legacy : 'All')
  const displaySubs = subHit ? [subHit.sub.name] : []
  // Scroll to marketplace on mount
  useEffect(()=>{
    const el = document.getElementById('marketplace')
    if(el) setTimeout(()=> el.scrollIntoView({behavior:'smooth'}), 200)
  },[displayCat, key])
  return <HomePage key={key || 'all'} initialCategory={displayCat} initialSubs={displaySubs} />
}

// Brand logos for the trending marquee. Simple Icons CDN renders each mark in ink.
const PARTNER_LOGOS: { name: string; slug: string }[] = [
  { name:'HP', slug:'hp' }, { name:'Dell', slug:'dell' }, { name:'Lenovo', slug:'lenovo' },
  { name:'ASUS', slug:'asus' }, { name:'Apple', slug:'apple' }, { name:'MSI', slug:'msi' },
  { name:'Acer', slug:'acer' }, { name:'Epson', slug:'epson' }, { name:'Samsung', slug:'samsung' },
  { name:'Intel', slug:'intel' }, { name:'AMD', slug:'amd' }, { name:'TP-Link', slug:'tplink' },
]

function BrandMark({ name, slug }: { name: string; slug: string }){
  const [failed, setFailed] = useState(false)
  return (
    <div title={name} className="h-11 w-24 shrink-0 rounded-xl border border-line-soft bg-paper-deep/50 grid place-items-center px-3">
      {failed
        ? <span className="text-[11px] font-black tracking-widest text-ink-soft">{name.toUpperCase()}</span>
        : <img src={`https://cdn.simpleicons.org/${slug}/12161F`} alt={name} width={80} height={22} className="h-[22px] w-[80px] object-contain opacity-70" onError={()=> setFailed(true)} />}
    </div>
  )
}

// ROOT - AdminSystem is the production admin (MFA, RBAC, staff, audit).
const HERO_SLIDES = [
  { src: '/img/hero/slide-1.webp', w: 626, h: 352 },
  { src: '/img/hero/slide-2.webp', w: 736, h: 414 },
  { src: '/img/hero/slide-3.webp', w: 735, h: 475 },
  { src: '/img/hero/slide-4.webp', w: 736, h: 414 },
  { src: '/img/hero/slide-5.webp', w: 735, h: 413 },
]

/** Hero photo slideshow — 4 second switch, first image eager, the rest lazy. */
function HeroSlideshow(){
  const [index, setIndex] = useState(0)
  useEffect(()=>{
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(()=> setIndex(i => (i + 1) % HERO_SLIDES.length), 4000)
    return ()=> window.clearInterval(id)
  }, [])
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-[#0B1220]">
      {HERO_SLIDES.map((slide, i)=>(
        <img
          key={slide.src}
          src={slide.src}
          alt=""
          width={slide.w}
          height={slide.h}
          loading={i===0 ? 'eager' : 'lazy'}
          fetchPriority={i===0 ? 'high' : 'low'}
          decoding="async"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out ${i===index ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
    </div>
  )
}

export default function App(){
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage/>} />
        <Route path="/shop" element={<ShopPage/>} />
        <Route path="/shop/:category" element={<ShopPage/>} />
        <Route path="/product/:slug" element={<ProductDetailPage/>} />
        <Route path="/checkout" element={<Checkout/>} />
        <Route path="/web-design" element={<WebDesign/>} />
        <Route path="/web-design/request" element={<WebDesignRequest/>} />
        <Route path="/web-design/request/success" element={<WebDesignSuccess/>} />
        <Route path="/components/glossary" element={<Glossary/>} />
        <Route path="/computer-finder" element={<ComputerFinder/>} />
        <Route path="/compare" element={<div className="max-w-[1000px] mx-auto p-4 lg:p-6"><h1 className="text-lg font-semibold mb-4">Interactive Component Comparisons</h1><ComparisonEngine /></div>} />
        <Route path="/upgrade" element={<div className="max-w-[1000px] mx-auto p-4 lg:p-6"><h1 className="text-lg font-semibold mb-4">Hardware Upgrade Guidance</h1><UpgradeGuidance /></div>} />
        <Route path="/admin" element={<AdminSystem/>} />
        <Route path="/admin/web-design-enquiries" element={<AdminSystem/>} />
      </Routes>
    </BrowserRouter>
  )
}
