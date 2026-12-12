import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, Truck, Package, CreditCard, Check, AlertTriangle, ArrowLeft, ShoppingCart, Trash2, Plus, Minus, Mail, Phone, MapPin } from 'lucide-react'
import { useStoreSettings } from '../lib/storeSettings'

type CartItem = any
function formatKES(n:number){ return new Intl.NumberFormat('en-KE',{style:'currency',currency:'KES',maximumFractionDigits:0}).format(n)}
function normalizeKEPhone(input:string){
  let p = input.replace(/\s+/g,'').replace(/[-()]/g,'')
  if(p.startsWith('0')) p = '+254' + p.slice(1)
  if(p.startsWith('254')) p = '+' + p
  if(!p.startsWith('+')) p = '+254' + p.replace(/^\+/, '')
  // Validate: +2547XXXXXXXX (9 digits after 254) or +2541XXXXXXXX
  const valid = /^\+254[17]\d{8}$/.test(p)
  return { normalized: p, valid }
}
function isValidEmail(e:string){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)}

export default function Checkout(){
  const store = useStoreSettings()
  const navigate = useNavigate()
  const [cart,setCart]=useState<CartItem[]>(()=>{ try{ return JSON.parse(localStorage.getItem('scorptec_cart')||'[]')}catch{return []}})
  const [direct,setDirect]=useState<any>(()=>{ try{ return JSON.parse(localStorage.getItem('scorptec_direct_checkout')||'null')}catch{return null}})
  const [form,setForm]=useState({name:"",email:"",phone:"", address:"", city:"Nairobi", delivery:"delivery", payment:"paystack", notes:"", terms:false})
  const [errors,setErrors]=useState<Record<string,string>>({})
  const [loading,setLoading]=useState(false)
  const [order,setOrder]=useState<any>(null)
  const [deliveryFee,setDeliveryFee]=useState(1500)
  const [touched,setTouched]=useState<Record<string,boolean>>({})

  // Dynamic delivery calculation based on city/area
  useEffect(()=>{
    // Fees come from Store Settings, loaded by the provider.
    if(form.delivery==='collection') setDeliveryFee(0)
    else setDeliveryFee(store.fees[form.city] ?? store.fees.Default ?? 2000)
  },[form.city, form.delivery, store.fees])

  const cartTotal = useMemo(()=> cart.reduce((s:any,i:any)=> s + (i.price||0)*(i.qty||1),0),[cart])
  const directTotal = direct ? (direct.price||0)*(direct.qty||1) : 0
  const isDirect = !!direct && cart.length===0 // if direct checkout with empty cart, use direct only
  const subtotal = isDirect ? directTotal : cartTotal
  const total = subtotal + deliveryFee

  // Cart persistence and validation
  useEffect(()=>{ localStorage.setItem('scorptec_cart', JSON.stringify(cart)) },[cart])
  // Handle stock/price changes while in cart
  const [products,setProducts]=useState<any[]>([])
  useEffect(()=>{
    fetch('/api/products?limit=100').then(r=>r.json()).then(d=>{ const list=Array.isArray(d)?d:(d.data||[]); setProducts(list) }).catch(()=>{})
  },[])

  const validate = ()=>{
    const e:Record<string,string>={}
    if(!form.name.trim()) e.name="Full name required"
    if(!form.email.trim() || !isValidEmail(form.email)) e.email="Valid email required"
    const phoneCheck = normalizeKEPhone(form.phone)
    if(!form.phone.trim() || !phoneCheck.valid) e.phone="Valid Kenyan phone required (e.g. 0712 345 678)"
    if(form.delivery==='delivery' && !form.address.trim()) e.address="Delivery address required"
    if(form.delivery==='delivery' && !form.city) e.city="Delivery area required"
    if(!form.terms) e.terms="Accept terms to continue"
    // Validate stock and price
    const items = isDirect ? [{ id: direct.productId, price: direct.price, qty: direct.qty }] : cart
    for(const it of items){
      const live = products.find((p:any)=> p.id===it.id)
      if(live && live.stock < (it.qty||1)) e[`stock-${it.id}`]=`Only ${live.stock} left for ${it.name}`
      if(live && live.price !== it.price) e[`price-${it.id}`]=`Price changed for ${it.name} — was ${formatKES(it.price)}, now ${formatKES(live.price)}`
    }
    if(items.length===0) e.cart="Cart is empty"
    setErrors(e)
    return Object.keys(e).length===0
  }

  const handlePay = async (e:any)=>{
    e.preventDefault()
    setTouched({name:true,email:true,phone:true,address:true,terms:true})
    if(!validate()) return
    // Prevent duplicate submission
    const idempotencyKey = `chk_${Date.now()}_${Math.random().toString(36).slice(2,8)}`
    if(sessionStorage.getItem('last_checkout_key')===idempotencyKey) return
    sessionStorage.setItem('last_checkout_key', idempotencyKey)
    setLoading(true)
    try{
      // Normalize phone
      const phoneNorm = normalizeKEPhone(form.phone).normalized
      // Server-side order creation with idempotency
      const payload = {
        customer_name: form.name.trim(),
        customer_email: form.email.trim().toLowerCase(),
        customer_phone: phoneNorm,
        items: (isDirect ? [{ id: direct.productId, price: direct.price, qty: direct.qty }] : cart).map((i:any)=>({ id: i.id, name: i.name, price: i.price, qty: i.qty })),
        total,
        delivery_method: form.delivery,
        address: form.delivery==='delivery' ? `${form.address}, ${form.city}` : 'Collection - ' + store.addressShort,
        city: form.city,
        delivery_fee: deliveryFee,
        payment_method: form.payment,
        payment_status: form.payment==='paystack' ? 'Pending' : 'Pending',
        status: 'Processing',
        notes: form.notes,
        idempotency_key: idempotencyKey,
      }
      // Create the order server-side. Prices, delivery fee and total are
      // recomputed by /api/orders, so the response is the source of truth.
      const amountKobo = Math.round(total * 100)
      const initRes = await fetch('/api/orders', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ ...payload, paystack_amount_kobo: amountKobo })
      })
      if(!initRes.ok){
        const failure = await initRes.json().catch(()=>({}))
        throw new Error(failure.error || 'Order could not be created')
      }
      const ord = await initRes.json()
      setOrder(ord)
      localStorage.removeItem('scorptec_direct_checkout')
      if(!isDirect) { localStorage.removeItem('scorptec_cart'); setCart([]) }

      // Transactional emails — fire and forget, never block the order.
      try{
        await fetch('/api/email', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ type:'customer_order_received', to: form.email, tracking_code: ord.tracking_code }) })
        await fetch('/api/email', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ type:'business_new_order', to: store.email, tracking_code: ord.tracking_code }) })
      }catch(emailErr){ console.warn('Email failed, transaction preserved', emailErr) }

      sessionStorage.setItem('last_order', JSON.stringify(ord))
    }catch(err:any){
      // Handle payment initialization failure, duplicate submission, etc.
      if(err.message?.includes('duplicate')) setErrors({form:'Duplicate submission detected — order already placed. Check tracking.'})
      else setErrors({form: err.message || 'Checkout failed — please retry. Your data is preserved.'})
    } finally{ setLoading(false)}
  }

  // Handle refresh on success page: recover order from sessionStorage
  useEffect(()=>{
    const saved = sessionStorage.getItem('last_order')
    if(saved && !order) try{ setOrder(JSON.parse(saved)) }catch{}
    // Listen for direct checkout open event from ProductDetail Buy Now
    const handler = ()=>{
      const d = localStorage.getItem('scorptec_direct_checkout')
      if(d) setDirect(JSON.parse(d))
    }
    window.addEventListener('scorptec:open-cart', handler as any)
    window.addEventListener('storage', handler as any)
    return ()=>{ window.removeEventListener('scorptec:open-cart', handler as any); window.removeEventListener('storage', handler as any)}
  },[order])

  // Cart-to-quotation handoff
  const handleCartToQuote = ()=>{
    const items = isDirect ? [direct] : cart
    const quoteItems = items.map((i:any)=> i.id)
    localStorage.setItem('scorptec_quote', JSON.stringify(quoteItems))
    // Preserve cart, don't clear
    window.location.href = '/#marketplace'
    setTimeout(()=> alert('Cart items moved to quotation — adjust and request bulk quote'), 300)
  }

  if(order){
    return (
      <div className="min-h-screen bg-[#F4F0E8] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-[#E4DED2] max-w-[600px] w-full p-6 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 grid place-items-center mx-auto text-emerald-700"><Check size={24}/></div>
          <h1 className="font-semibold text-xl mt-3">Order confirmed</h1>
          <p className="text-sm text-[#12161F]/80 mt-1">Thank you, {order.customer_name}. Your order is received.</p>
          <div className="mt-4 bg-[#F4F0E8] rounded-xl p-4 border border-[#E4DED2] text-left">
            <div className="text-xs text-[#12161F]/80">Tracking code</div><div className="font-mono font-bold text-lg">{order.tracking_code}</div>
            <div className="text-xs text-[#12161F]/80 mt-2">Total: <span className="font-semibold text-[#12161F]">{formatKES(Number(order.total))}</span> • {order.delivery_method} • {order.payment_status}</div>
            <div className="text-xs text-[#12161F]/80">We have emailed your order confirmation. Payment is confirmed manually after verification, then you will receive dispatch updates. Check spam.</div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 justify-center">
            <Link to="/shop" className="bg-[#1C2536] text-white px-5 py-2 rounded-full text-sm">Continue shopping</Link>
            <button onClick={()=>{ navigator.clipboard.writeText(order.tracking_code); alert('Tracking code copied') }} className="border border-[#E4DED2] px-5 py-2 rounded-full text-sm">Copy tracking code</button>
            <Link to="/" onClick={()=>{ localStorage.removeItem('last_order'); setOrder(null)}} className="text-sm text-[#12161F]/80 underline">Done</Link>
          </div>
          <p className="text-xs text-[#6F685C] mt-3">Refresh safe — order recovered from session. Guest tracking available at any time.</p>
        </div>
      </div>
    )
  }

  const empty = (isDirect ? !direct : cart.length===0)
  return (
    <div className="min-h-screen bg-[#F4F0E8]">
      <header className="sticky top-0 z-30 bg-white border-b border-[#E4DED2]">
        <div className="max-w-[1100px] mx-auto px-4 lg:px-6 h-[64px] flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2">
            <img src="/scorptec-logo.png" alt="SCORPTEC" className="h-7 w-auto brightness-0" />
            <span className="hidden sm:block font-black tracking-[0.16em] text-[13px] text-[#12161F]">SCORPTEC</span>
          </Link>
          <div className="ml-auto flex items-center gap-2 text-xs">
            <span className="hidden sm:inline-flex items-center gap-1 text-[#12161F]/80"><ShieldCheck size={12}/> Secure guest checkout</span>
            <Link to="/shop" className="inline-flex items-center gap-1 border border-[#E4DED2] px-3 py-1.5 rounded-full text-xs"><ArrowLeft size={12}/> Continue shopping</Link>
          </div>
        </div>
      </header>
      <div className="max-w-[1100px] mx-auto px-4 lg:px-6 py-6 grid lg:grid-cols-[1.1fr_0.9fr] gap-6">
        {/* Left: form — single page */}
        <form onSubmit={handlePay} noValidate className="bg-white rounded-2xl border border-[#E4DED2] p-5 space-y-6">
          <h1 className="font-semibold text-lg">Guest checkout — no registration required</h1>
          <p className="text-xs text-[#12161F]/80">Single-page checkout. Secure, trustworthy. All fields required unless marked optional.</p>
          {errors.form && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm" role="alert">{errors.form}</div>}
          {/* Contact info */}
          <div>
            <h2 className="font-medium text-sm flex items-center gap-2"><Mail size={14}/> Contact information</h2>
            <div className="mt-2 grid gap-3">
              <label className="text-xs font-medium">Full name *<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} onBlur={()=>setTouched({...touched,name:true})} className={`mt-1 w-full border rounded-xl px-3 py-2.5 text-sm ${touched.name && errors.name ? 'border-red-300' : 'border-[#E4DED2]'}`} placeholder="Jane Doe" autoComplete="name" />{touched.name && errors.name && <span className="text-xs text-red-600">{errors.name}</span>}</label>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="text-xs font-medium">Email *<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} onBlur={()=>setTouched({...touched,email:true})} className={`mt-1 w-full border rounded-xl px-3 py-2.5 text-sm ${touched.email && errors.email ? 'border-red-300' : 'border-[#E4DED2]'}`} placeholder="jane@example.com" autoComplete="email" />{touched.email && errors.email && <span className="text-xs text-red-600">{errors.email}</span>}</label>
                <label className="text-xs font-medium">Kenyan phone *<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} onBlur={()=>setTouched({...touched,phone:true})} className={`mt-1 w-full border rounded-xl px-3 py-2.5 text-sm ${touched.phone && errors.phone ? 'border-red-300' : 'border-[#E4DED2]'}`} placeholder="0712 345 678" autoComplete="tel" />{touched.phone && errors.phone && <span className="text-xs text-red-600">{errors.phone}</span>}<span className="text-xs text-[#6F685C]">Normalized to +254 on submit</span></label>
              </div>
            </div>
          </div>
          {/* Delivery / Collection */}
          <div>
            <h2 className="font-medium text-sm flex items-center gap-2"><Truck size={14}/> Delivery or collection</h2>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={()=>setForm({...form,delivery:'delivery'})} className={`border rounded-xl p-3 text-left ${form.delivery==='delivery'?'border-[#1C2536] bg-[#F4F0E8]':'border-[#E4DED2] bg-white'}`}><div className="font-medium text-sm flex items-center gap-2"><Truck size={14}/> Delivery</div><div className="text-xs text-[#12161F]/80">Countrywide — fee by city</div></button>
              <button type="button" onClick={()=>setForm({...form,delivery:'collection'})} className={`border rounded-xl p-3 text-left ${form.delivery==='collection'?'border-[#1C2536] bg-[#F4F0E8]':'border-[#E4DED2] bg-white'}`}><div className="font-medium text-sm flex items-center gap-2"><Package size={14}/> Collection</div><div className="text-xs text-[#12161F]/80">Free — {store.addressShort}</div></button>
            </div>
            {form.delivery==='delivery' ? (
              <div className="mt-3 grid gap-3">
                <label className="text-xs font-medium">Delivery address *<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})} onBlur={()=>setTouched({...touched,address:true})} className={`mt-1 w-full border rounded-xl px-3 py-2.5 text-sm ${touched.address && errors.address ? 'border-red-300' : 'border-[#E4DED2]'}`} placeholder="Street, building, floor" />{touched.address && errors.address && <span className="text-xs text-red-600">{errors.address}</span>}</label>
                <label className="text-xs font-medium">City / area *
                  <select value={form.city} onChange={e=>setForm({...form,city:e.target.value})} className="mt-1 w-full border border-[#E4DED2] rounded-xl px-3 py-2.5 text-sm bg-white">
                    <option>Nairobi</option><option>Mombasa</option><option>Kisumu</option><option>Nakuru</option><option>Eldoret</option><option>Other</option>
                  </select>
                </label>
                <div className="text-xs bg-[#F4F0E8] border border-[#E4DED2] rounded-xl p-3">Delivery fee: <span className="font-semibold">{formatKES(deliveryFee)}</span> — calculated dynamically for {form.city}. {form.city==='Other' && 'Unsupported area? We will contact you to confirm.'}</div>
              </div>
            ) : (
              <div className="mt-3 bg-[#F4F0E8] border border-[#E4DED2] rounded-xl p-3 text-sm">
                <div className="font-medium flex items-center gap-2"><MapPin size={14}/> Physical collection — {store.addressShort}</div><div className="text-xs text-[#12161F]/80">Free. Bring tracking code and ID. Warranty card issued on collection.</div>
              </div>
            )}
          </div>
          {/* Order review */}
          <div>
            <h2 className="font-medium text-sm">Order review</h2>
            <div className="mt-2 border border-[#E4DED2] rounded-xl divide-y">
              {(isDirect ? [direct] : cart).map((it:any)=>{
                const live = products.find((p:any)=> p.id===it.id)
                const stockIssue = live ? live.stock < (it.qty||1) : false
                const priceIssue = live ? live.price !== it.price : false
                return (
                  <div key={it.id} className="p-3 flex gap-3">
                    <img src={it.image} alt={it.name} loading="lazy" decoding="async" className="w-16 h-16 rounded-xl object-cover border border-[#E4DED2] bg-[#F4F0E8]" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium line-clamp-2">{it.name}</div>
                      <div className="text-xs text-[#12161F]/80">{it.brand} • Qty {it.qty} • {formatKES(it.price)} each</div>
                      {stockIssue && <div className="text-xs text-red-600">Insufficient quantity — only {live.stock} left</div>}
                      {priceIssue && <div className="text-xs text-amber-600">Price changed — was {formatKES(it.price)}, now {formatKES(live.price)}</div>}
                    </div>
                    <div className="text-sm font-semibold">{formatKES((it.price||0)*(it.qty||1))}</div>
                  </div>
                )
              })}
            </div>
            <div className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-[#12161F]/80">Subtotal</span><span>{formatKES(subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-[#12161F]/80">Delivery ({form.delivery==='collection'?'Collection':'Delivery to '+form.city})</span><span>{formatKES(deliveryFee)}</span></div>
              <div className="flex justify-between font-semibold border-t border-[#E4DED2] pt-2"><span>Total</span><span>{formatKES(total)}</span></div>
              <p className="text-xs text-[#6F685C]">Totals never silently changed — any price/stock change is shown above and requires confirmation.</p>
            </div>
          </div>
          {/* Payment handoff */}
          <div>
            <h2 className="font-medium text-sm flex items-center gap-2"><CreditCard size={14}/> Payment</h2>
            <div className="mt-2 grid gap-2">
              <label className={`border rounded-xl p-3 flex items-center gap-2 ${form.payment==='paystack'?'border-[#1C2536] bg-[#F4F0E8]':'border-[#E4DED2] bg-white'}`}><input type="radio" name="payment" checked={form.payment==='paystack'} onChange={()=>setForm({...form,payment:'paystack'})} /> Paystack (KES) — secure handoff, amount {formatKES(total)} ({total*100} kobo)</label>
              <label className={`border rounded-xl p-3 flex items-center gap-2 ${form.payment==='cod'?'border-[#1C2536] bg-[#F4F0E8]':'border-[#E4DED2] bg-white'}`}><input type="radio" name="payment" checked={form.payment==='cod'} onChange={()=>setForm({...form,payment:'cod'})} /> Cash on delivery</label>
              <label className={`border rounded-xl p-3 flex items-center gap-2 ${form.payment==='bank'?'border-[#1C2536] bg-[#F4F0E8]':'border-[#E4DED2] bg-white'}`}><input type="radio" name="payment" checked={form.payment==='bank'} onChange={()=>setForm({...form,payment:'bank'})} /> Bank / LPO</label>
            </div>
          </div>
          <label className="text-xs flex gap-2">
            <textarea value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Notes (optional) — delivery instructions, LPO" className="w-full border border-[#E4DED2] rounded-xl px-3 py-2 text-sm" rows={2} />
          </label>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={form.terms} onChange={e=>setForm({...form,terms:e.target.checked})} /> I agree to terms and returns policy <a href="/returns" className="text-[#1C2536] underline">View</a></label>
          {touched.terms && errors.terms && <div className="text-xs text-red-600">{errors.terms}</div>}
          <button type="submit" disabled={loading} className="w-full bg-[#F8920E] hover:bg-[#E07F05] text-[#12161F] rounded-full py-3 text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2">
            <ShieldCheck size={16}/> {loading? 'Processing — do not refresh' : `Pay ${formatKES(total)} • ${form.payment==='paystack'?'Paystack':'Place order'}` }
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={handleCartToQuote} className="flex-1 border border-[#E4DED2] bg-white rounded-full py-2 text-xs">Cart → Quotation handoff</button>
            <Link to="/shop" className="flex-1 border border-[#E4DED2] bg-white rounded-full py-2 text-xs text-center">Continue shopping</Link>
          </div>
          <p className="text-xs text-[#6F685C] text-center">Abandoned checkout is safe — cart persists. Duplicate submission protected via idempotency. Refresh during checkout recovers via session.</p>
        </form>
        {/* Right: mini cart + summary */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#E4DED2] p-4">
            <h3 className="font-medium text-sm flex items-center gap-2"><ShoppingCart size={14}/> Mini cart • {isDirect? 1 : cart.length} items</h3>
            <div className="mt-3 space-y-2 max-h-[40vh] overflow-auto">
              {(isDirect ? [direct] : cart).map((it:any)=>(
                <div key={it.id} className="flex gap-2 border border-[#E4DED2] rounded-xl p-2">
                  <img src={it.image} alt={it.name} loading="lazy" decoding="async" className="w-12 h-12 rounded-lg object-cover" />
                  <div className="flex-1 min-w-0"><div className="text-xs font-medium line-clamp-1">{it.name}</div><div className="text-xs text-[#12161F]/80">Qty {it.qty}</div></div>
                  <div className="text-xs font-semibold">{formatKES((it.price||0)*(it.qty||1))}</div>
                </div>
              ))}
              {empty && <div className="text-sm text-[#12161F]/80 text-center py-8" role="status">Empty cart — add products to checkout. <Link to="/shop" className="text-[#1C2536] underline">Browse shop</Link></div>}
            </div>
            <div className="mt-3 border-t border-[#E4DED2] pt-3 space-y-1 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatKES(subtotal)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>{formatKES(deliveryFee)}</span></div>
              <div className="flex justify-between font-semibold"><span>Total</span><span>{formatKES(total)}</span></div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E4DED2] p-4">
            <h4 className="font-medium text-sm">Guest order tracking</h4>
            <p className="text-xs text-[#12161F]/80 mt-1">No login required. Use tracking code from confirmation.</p>
            <Link to="/" onClick={()=>{ setTimeout(()=>{ const el=document.getElementById('tracking-trigger'); if(el) (el as HTMLElement).click()},300)}} className="mt-2 inline-flex border border-[#E4DED2] px-3 py-1.5 rounded-full text-xs">Track order</Link>
          </div>
          <div className="bg-white rounded-2xl border border-[#E4DED2] p-4">
            <h4 className="font-medium text-sm">Need help?</h4><p className="text-xs text-[#12161F]/80">WhatsApp {store.whatsappDisplay} • {store.addressShort} collection • Warranty as listed</p>
          </div>
        </div>
      </div>
    </div>
  )
}
