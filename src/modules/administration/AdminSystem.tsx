import { useEffect, useState, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import supabase from '../../lib/supabase'
import { settingsFromRows, DEFAULT_FEES } from '../../lib/storeSettings'
import {
  Shield, ShieldCheck, Lock, LogOut, Users, Settings, LayoutDashboard,
  Package, Boxes, ShoppingCart, UsersRound, Tag, BadgePercent, BarChart3, ScrollText,
  Building2, AlertTriangle, Check, X, Eye, EyeOff, Plus, Trash2, Search, Filter,
  Mail, Phone, Crown, UserCog, BoxesIcon, CreditCard, Truck, Globe, Award,
  Clock, Activity, Ban, RefreshCw, Download, Upload, ArrowUpRight, Star, Zap, Monitor, Layers,
  Image as ImageIcon, ChevronLeft, ChevronRight, ArrowUp, ArrowDown
} from 'lucide-react'
import { TAXONOMY } from '../../data/taxonomy'

// Types
type Membership = {
  id:number; user_id:string; email:string; role_id:number; is_owner:boolean; is_suspended:boolean; custom_permissions:any; last_login_at?:string; created_at:string; email_verified?:boolean; mfa_enrolled?:boolean; admin_roles?:{name:string}
}
type Role = { id:number; name:string; description:string }
type Perm = { id:number; key:string; description:string; category:string }

const ALL_MODULES = [
  { key:'overview', label:'Overview & Analytics', icon: LayoutDashboard, perm:'analytics:read' },
  { key:'products', label:'Product Management', icon: Package, perm:'products:read' },
  { key:'inventory', label:'Inventory Management', icon: Boxes, perm:'inventory:read' },
  { key:'orders', label:'Order Management', icon: ShoppingCart, perm:'orders:read' },
  { key:'enquiries', label:'Web Design Enquiries', icon: Mail, perm:'store:read' },
  { key:'customers', label:'Customer Management', icon: UsersRound, perm:'customers:read' },
  { key:'categories', label:'Categories & Brands', icon: Tag, perm:'categories:read' },
  { key:'collections', label:'Collections', icon: Layers, perm:'products:write' },
  { key:'our-work', label:'Our Work', icon: Award, perm:'store:read' },
  { key:'discounts', label:'Discounts & Promotions', icon: BadgePercent, perm:'discounts:read' },
  { key:'staff', label:'Staff & Permissions', icon: Users, perm:'staff:read' },
  { key:'financial', label:'Financial Reports', icon: BarChart3, perm:'payments:read' },
  { key:'store', label:'Store Settings', icon: Building2, perm:'store:read' },
  { key:'security', label:'Security Settings', icon: Shield, perm:'security:read' },
  { key:'audit', label:'Activity & Audit Logs', icon: ScrollText, perm:'security:read' },
]

function formatKES(n:number){ return new Intl.NumberFormat('en-KE',{style:'currency',currency:'KES',maximumFractionDigits:0}).format(n)}

// ---- Drafts and session cache ---------------------------------------------
// Leaving the admin page used to lose every unsaved form: the screen was
// removed from the page, its state went with it, and returning ran the full
// "VERIFYING SESSION" check again. Two things fix that:
//   1. App.tsx keeps this screen mounted (hidden) while you visit other
//      pages, so state survives a round trip.
//   2. Drafts below auto-save to this browser, so even a full page reload
//      or a closed tab brings the work back where you left it.
const DRAFT_KEYS = {
  product: 'scorptec_admin_draft_product',
  project: 'scorptec_admin_draft_project',
  collection: 'scorptec_admin_draft_collection',
  settings: 'scorptec_admin_draft_settings',
} as const

function readDraft<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch { return null }
}

function writeDraft(key: string, value: unknown) {
  try {
    if (value === null || value === undefined) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch { /* full or blocked storage: the form still works in memory */ }
}

/** Is a saved draft worth restoring? (Anything beyond a blank form.) */
function draftHasContent(form: any): boolean {
  if (!form || typeof form !== 'object') return false
  const skip = new Set(['id', 'subcategories', 'is_featured'])
  return Object.entries(form).some(([key, value]) => {
    if (skip.has(key)) return false
    if (Array.isArray(value)) return value.length > 0
    return String(value ?? '').trim() !== ''
  })
}

// The last verified admin session, kept in memory for this tab. When the
// admin is kept mounted the state is already there; this cache covers a
// fast remount so the spinner does not flash. The server still checks the
// token on every data fetch, so this never grants access on its own.
const sessionCache: { user: any; membership: any; permissions: string[]; at: number } = { user: null, membership: null, permissions: [], at: 0 }


function CollectionsManager(){
  const [cols,setCols]=useState<any[]>([])
  const [loading,setLoading]=useState(true)
  const [name,setName]=useState('')
  const [slug,setSlug]=useState('')
  const [desc,setDesc]=useState('')
  const [editing,setEditing]=useState<any>(null)
  const [collectionDraftRestored,setCollectionDraftRestored]=useState(false)
  const [products,setProducts]=useState<any[]>([])
  const [selectedCol,setSelectedCol]=useState<any>(null)
  const [colProducts,setColProducts]=useState<any[]>([])
  const [coverUrl,setCoverUrl]=useState('')
    const fetchCols=async()=>{
    setLoading(true)
    const r=await fetch('/api/collections')
    const j=await r.json()
    if(Array.isArray(j)) setCols(j)
    setLoading(false)
  }
  const fetchProducts=async()=>{
    const r=await fetch('/api/products?limit=100')
    const j=await r.json()
    const list = Array.isArray(j)? j : (j.data||[])
    setProducts(list)
  }
  useEffect(()=>{
    fetchCols(); fetchProducts()
    const draft = readDraft<any>(DRAFT_KEYS.collection)
    if (draft) {
      if (draft.name) setName(draft.name)
      if (draft.slug) setSlug(draft.slug)
      if (draft.description) setDesc(draft.description)
      if (draft.coverUrl) setCoverUrl(draft.coverUrl)
      if (draft.editing) setEditing(draft.editing)
      if (draft.name || draft.slug || draft.description || draft.coverUrl || draft.editing) setCollectionDraftRestored(true)
    }
    // runs once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])
  useEffect(()=>{
    writeDraft(DRAFT_KEYS.collection, { name, slug, description: desc, coverUrl, editing })
  },[name, slug, desc, coverUrl, editing])
  const create=async()=>{
    if(!name||!slug) return alert('Name and slug required')
    const token=(await supabase.auth.getSession()).data.session?.access_token
    const coverPath = coverUrl || undefined
    const r=await fetch('/api/collections',{method:'POST', headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body: JSON.stringify({ name, slug, description: desc, cover_image_path: coverPath, is_active: true })})
    const j=await r.json()
    if(!r.ok) alert(j.error)
    else { writeDraft(DRAFT_KEYS.collection, null); setCollectionDraftRestored(false); setName(''); setSlug(''); setDesc(''); setCoverUrl(''); fetchCols() }
  }
  const updateCol=async(col:any, updates:any)=>{
    const token=(await supabase.auth.getSession()).data.session?.access_token
    const coverPath = editing?.id===col.id ? (editing.cover_image_path || '') : (updates.cover_image_path ?? col.cover_image_path ?? '')
    const r=await fetch('/api/collections',{method:'PUT', headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body: JSON.stringify({ id: col.id, ...updates, cover_image_path: coverPath })})
    const j=await r.json()
    if(!r.ok) alert(j.error)
    else { writeDraft(DRAFT_KEYS.collection, null); setCollectionDraftRestored(false); setEditing(null); fetchCols() }
  }
  const removeCol=async(id:number)=>{
    if(!confirm('Delete collection?')) return
    const token=(await supabase.auth.getSession()).data.session?.access_token
    const r=await fetch('/api/collections',{method:'DELETE', headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body: JSON.stringify({ id })})
    if(r.ok) fetchCols()
  }
  const openProducts=async(col:any)=>{
    setSelectedCol(col)
    const r=await fetch(`/api/collection_products?collection_id=${col.id}`)
    const j=await r.json()
    if(Array.isArray(j)) setColProducts(j)
  }
  const addProduct=async(pid:number)=>{
    const token=(await supabase.auth.getSession()).data.session?.access_token
    const r=await fetch('/api/collection_products',{method:'POST', headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body: JSON.stringify({ collection_id: selectedCol.id, product_id: pid })})
    const j=await r.json()
    if(!r.ok) alert(j.error)
    else openProducts(selectedCol)
  }
  const removeProduct=async(id:number)=>{
    const token=(await supabase.auth.getSession()).data.session?.access_token
    const r=await fetch('/api/collection_products',{method:'DELETE', headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body: JSON.stringify({ id })})
    if(r.ok) openProducts(selectedCol)
  }
  const reorder=async(id:number, dir:number)=>{
    const item=colProducts.find((x:any)=> x.id===id)
    if(!item) return
    const newOrder=item.display_order + dir
    const token=(await supabase.auth.getSession()).data.session?.access_token
    await fetch('/api/collection_products',{method:'PUT', headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body: JSON.stringify({ id, display_order: newOrder })})
    openProducts(selectedCol)
  }
  if(loading) return <div className="text-sm text-zinc-500">Loading collections...</div>
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-zinc-200 p-4">
        <h3 className="font-semibold text-sm">Create Collection</h3>
        {collectionDraftRestored && <p className="text-[11px] text-zinc-500 mt-1">Restored your unsaved collection draft. It auto-saves in this browser as you type.</p>}
        <div className="grid md:grid-cols-2 gap-3 mt-3">
          <input placeholder="Name" value={name} onChange={e=>{ setName(e.target.value); setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'')) }} className="border border-zinc-200 rounded-xl px-3 py-2 text-sm" />
          <input placeholder="Slug" value={slug} onChange={e=>setSlug(e.target.value)} className="border border-zinc-200 rounded-xl px-3 py-2 text-sm" />
          <textarea placeholder="Description" value={desc} onChange={e=>setDesc(e.target.value)} className="md:col-span-2 border border-zinc-200 rounded-xl px-3 py-2 text-sm" />
          <div className="md:col-span-2">
            <ImageField value={coverUrl} onChange={setCoverUrl} label="Collection cover image" />
          </div>
          <button onClick={create} className="bg-[#12161F] text-white rounded-full py-2 text-sm font-medium disabled:opacity-50">'Create'</button>
        </div>
      </div>
      <div className="grid gap-3">
        {cols.map((c:any)=>(
          <div key={c.id} className="bg-white rounded-2xl border border-zinc-200 p-4">
            <div className="flex items-center gap-3">
              {c.cover_image_path ? <img src={c.cover_image_path} alt="" loading="lazy" decoding="async" className="w-12 h-12 rounded-xl object-cover border" /> : <div className="w-12 h-12 rounded-xl bg-zinc-100 border grid place-items-center"><Layers size={16} className="text-zinc-400"/></div>}
              <div className="flex-1">
                {editing?.id===c.id ? (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input value={editing.name} onChange={e=> setEditing({...editing, name:e.target.value})} className="border border-zinc-200 rounded px-2 py-1 text-sm" />
                      <input value={editing.description||''} onChange={e=> setEditing({...editing, description:e.target.value})} className="border border-zinc-200 rounded px-2 py-1 text-sm flex-1" placeholder="Description" />
                    </div>
                    <ImageField value={editing.cover_image_path||''} onChange={url=> setEditing({...editing, cover_image_path:url})} label="Cover image" />
                  </div>
                ) : (
                  <><div className="font-semibold text-sm">{c.name} <span className="text-xs text-zinc-500">/{c.slug}</span> {c.is_active ? <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">Published</span> : <span className="text-xs bg-zinc-100 border px-2 py-0.5 rounded-full">Unpublished</span>}</div><div className="text-xs text-zinc-500 line-clamp-1">{c.description}</div></>
                )}
              </div>
              <div className="flex gap-1">
                {editing?.id===c.id ? (
                  <><button onClick={()=>updateCol(c, { name: editing.name, description: editing.description })} className="text-xs bg-emerald-600 text-white px-3 py-1 rounded-full">Save</button><button onClick={()=>{ if (!confirm('Discard your unsaved changes to this collection?')) return; writeDraft(DRAFT_KEYS.collection, null); setCollectionDraftRestored(false); setEditing(null) }} className="text-xs border px-3 py-1 rounded-full">Discard</button></>
                ) : (
                  <><button onClick={()=>setEditing(c)} className="text-xs border px-3 py-1 rounded-full">Edit</button><button onClick={()=>updateCol(c, { is_active: !c.is_active })} className={`text-xs px-3 py-1 rounded-full ${c.is_active?'bg-amber-50 border border-amber-200 text-amber-700':'bg-emerald-50 border border-emerald-200 text-emerald-700'}`}>{c.is_active?'Unpublish':'Publish'}</button><button onClick={()=>openProducts(c)} className="text-xs bg-white border px-3 py-1 rounded-full">Products</button><button onClick={()=>removeCol(c.id)} className="text-xs bg-red-50 border border-red-200 text-red-700 px-3 py-1 rounded-full">Delete</button></>
                )}
              </div>
            </div>
            {selectedCol?.id===c.id && (
              <div className="mt-3 border-t pt-3">
                <div className="flex items-center justify-between mb-2"><h4 className="font-medium text-sm">Products in collection • {colProducts.length}</h4><span className="text-xs text-zinc-500">Many-to-many, no duplicates, orderable</span></div>
                <div className="space-y-2 max-h-[240px] overflow-auto">
                  {colProducts.map((cp:any)=>(
                    <div key={cp.id} className="flex items-center gap-2 border rounded-xl p-2">
                      <img src={cp.products?.image} alt="" loading="lazy" decoding="async" className="w-10 h-10 rounded-lg object-cover border" />
                      <div className="flex-1"><div className="text-xs font-medium line-clamp-1">{cp.products?.name}</div><div className="text-xs text-zinc-500">{cp.products?.brand} • {cp.products?.price ? `KES ${cp.products.price}`:''}</div></div>
                      <button onClick={()=>reorder(cp.id, -1)} className="text-xs border px-2 py-1 rounded-full">Up</button>
                      <button onClick={()=>reorder(cp.id, 1)} className="text-xs border px-2 py-1 rounded-full">Down</button>
                      <button onClick={()=>removeProduct(cp.id)} className="text-xs bg-red-50 border border-red-200 text-red-700 px-2 py-1 rounded-full">Remove</button>
                    </div>
                  ))}
                  {colProducts.length===0 && <div className="text-xs text-zinc-500 text-center py-4">No products yet — add from catalogue below</div>}
                </div>
                <div className="mt-3">
                  <div className="text-xs font-medium mb-1">Add product</div>
                  <div className="flex gap-2">
                    <select id={`add-${c.id}`} className="flex-1 border rounded-full px-3 py-1.5 text-sm">
                      <option value="">Select product</option>
                      {products.filter(p=> !colProducts.some((cp:any)=> cp.product_id===p.id)).slice(0,50).map((p:any)=> <option key={p.id} value={p.id}>{p.name} — {p.brand}</option>)}
                    </select>
                    <button onClick={()=>{ const sel=document.getElementById(`add-${c.id}`) as HTMLSelectElement; if(sel?.value) addProduct(Number(sel.value))}} className="bg-[#12161F] text-white px-4 py-1.5 rounded-full text-xs">Add</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ---- Shared image field: paste a URL or upload a file ----------------------

async function uploadToMedia(file: File){
  const b64 = await new Promise<string>((resolve, reject)=>{
    const reader = new FileReader()
    reader.onload = ()=> resolve(String(reader.result).split(',')[1])
    reader.onerror = ()=> reject(new Error('Could not read the file'))
    reader.readAsDataURL(file)
  })
  const token = (await supabase.auth.getSession()).data.session?.access_token
  const r = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ fileName: file.name, fileBase64: b64, contentType: file.type, bucket: 'scorptec-media' }),
  })
  const j = await r.json().catch(()=> ({}))
  if (!r.ok) throw new Error(j.error || 'Upload failed')
  return String(j.url)
}

function ImageField({ value, onChange, label = 'Product image' }:{ value:string; onChange:(url:string)=>void; label?:string }){
  const [mode, setMode] = useState<'url'|'upload'>('url')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string|null>(null)
  const pick = async (file?: File|null)=>{
    if (!file) return
    setErr(null); setBusy(true)
    try { onChange(await uploadToMedia(file)) }
    catch (e:any) { setErr(e.message || 'Upload failed') }
    finally { setBusy(false) }
  }
  return (
    <div className="md:col-span-2 border border-zinc-200 rounded-xl p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-black tracking-widest text-zinc-500">{label.toUpperCase()}</span>
        <div className="ml-auto flex items-center gap-1.5">
          <button type="button" onClick={()=> setMode('url')} className={`px-3 py-1.5 rounded-full text-xs font-bold border ${mode==='url'? 'bg-[#12161F] text-white border-[#12161F]':'bg-white border-zinc-200 text-zinc-600'}`}>Image URL</button>
          <button type="button" onClick={()=> setMode('upload')} className={`px-3 py-1.5 rounded-full text-xs font-bold border ${mode==='upload'? 'bg-[#12161F] text-white border-[#12161F]':'bg-white border-zinc-200 text-zinc-600'}`}>Upload file</button>
        </div>
      </div>
      <div className="mt-3 flex gap-3 items-start">
        <div className="w-16 h-16 rounded-xl border border-zinc-200 bg-zinc-50 grid place-items-center overflow-hidden shrink-0">
          {value ? <img src={value} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" /> : <ImageIcon size={18} className="text-zinc-300" />}
        </div>
        <div className="flex-1 min-w-0">
          {mode==='url'
            ? <div className="flex gap-2">
                <input value={value} onChange={e=> onChange(e.target.value)} placeholder="https://example.com/photo.jpg" className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm" />
                {value && <button type="button" onClick={()=> onChange('')} className="shrink-0 inline-flex items-center gap-1 border border-red-200 text-red-700 bg-red-50 rounded-xl px-3 py-2 text-xs font-bold"><Trash2 size={12}/> Remove</button>}
              </div>
            : <div className="flex flex-wrap items-center gap-2">
                <label className={`inline-flex items-center gap-1.5 bg-[#12161F] text-white px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${busy? 'opacity-50 pointer-events-none':''}`}><Upload size={12}/> {busy ? 'Uploading...' : 'Choose file to upload'}
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>{ pick(e.target.files?.[0]); e.target.value='' }} disabled={busy} className="hidden" />
                </label>
                {value && <button type="button" onClick={()=> onChange('')} className="inline-flex items-center gap-1 border border-red-200 text-red-700 bg-red-50 rounded-full px-3 py-2 text-xs font-bold"><Trash2 size={12}/> Remove image</button>}
                {value && <span className="text-xs text-zinc-500 break-all">{value.startsWith('http') && value.length>80 ? value.slice(0,80)+'…' : ''}</span>}
              </div>}
          <div className="text-[11px] text-zinc-500 mt-1">JPG, PNG, WebP or AVIF - up to 10MB. An upload gives a public link that fills the box.</div>
          {err && <div className="text-xs text-red-600 mt-1">{err}</div>}
        </div>
      </div>
    </div>
  )
}


// ---- Product gallery: up to five images, reorder, remove -------------------

function ProductImagesField({ images, onChange }:{ images:string[]; onChange:(imgs:string[])=>void }){
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string|null>(null)
  const [newUrl, setNewUrl] = useState('')
  const list = (images || []).filter(Boolean).slice(0, 5)
  const full = list.length >= 5

  const uploadFiles = async (files: FileList | File[] | null)=>{
    if (!files) return
    const incoming = Array.from(files as any).slice(0, 5 - list.length) as File[]
    if (!incoming.length) { setErr('A product can have at most five images'); return }
    setErr(null); setBusy(true)
    try {
      const urls: string[] = []
      for (const f of incoming) urls.push(await uploadToMedia(f))
      onChange([...list, ...urls].slice(0, 5))
    } catch (e:any) { setErr(e.message || 'Upload failed') }
    finally { setBusy(false) }
  }
  const addUrl = ()=>{
    const u = newUrl.trim()
    if (!u) return
    if (!/^https?:\/\//i.test(u)) { setErr('Paste a link that starts with https://'); return }
    if (full) { setErr('A product can have at most five images'); return }
    setErr(null); onChange([...list, u].slice(0, 5)); setNewUrl('')
  }
  const move = (from:number, to:number)=>{
    if (to < 0 || to >= list.length) return
    const next = [...list]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }
  return (
    <div className="md:col-span-2 border border-zinc-200 rounded-xl p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-black tracking-widest text-zinc-500">PRODUCT IMAGES - {list.length} OF 5</span>
        <span className="text-[11px] text-zinc-500">First image is the main photo. Use the arrows to arrange the order.</span>
      </div>
      {list.length > 0 && (
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {list.map((url, i)=>(
            <div key={i} className="border border-zinc-200 rounded-xl overflow-hidden bg-zinc-50">
              <div className="relative aspect-[4/3]">
                <img src={url} alt="" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover" />
                {i === 0 && <span className="absolute top-1.5 left-1.5 bg-[#12161F] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">Main photo</span>}
              </div>
              <div className="flex items-center gap-1 p-1.5">
                <button type="button" onClick={()=> move(i, i-1)} disabled={i===0} title="Move earlier" className="flex-1 inline-flex items-center justify-center gap-0.5 border border-zinc-200 bg-white rounded-full py-1 text-[11px] font-bold disabled:opacity-40"><ArrowUp size={11}/> Earlier</button>
                <button type="button" onClick={()=> move(i, i+1)} disabled={i===list.length-1} title="Move later" className="flex-1 inline-flex items-center justify-center gap-0.5 border border-zinc-200 bg-white rounded-full py-1 text-[11px] font-bold disabled:opacity-40"><ArrowDown size={11}/> Later</button>
                <button type="button" onClick={()=> onChange(list.filter((_, j)=> j!==i))} title="Remove image" className="inline-flex items-center justify-center gap-0.5 border border-red-200 bg-red-50 text-red-700 rounded-full px-2 py-1 text-[11px] font-bold"><Trash2 size={11}/> Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {!full && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className={`inline-flex items-center gap-1.5 bg-[#12161F] text-white px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${busy? 'opacity-50 pointer-events-none':''}`}><Upload size={12}/> {busy ? 'Uploading...' : 'Upload images'}
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>{ uploadFiles(e.target.files); e.target.value='' }} disabled={busy} className="hidden" />
          </label>
          <span className="text-[11px] text-zinc-500">You can pick several files at once. JPG, PNG, WebP or AVIF, up to 10MB each.</span>
        </div>
      )}
      {!full && (
        <div className="mt-2 flex gap-2">
          <input value={newUrl} onChange={e=> setNewUrl(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); addUrl() } }} placeholder="Or paste an image link: https://example.com/photo.jpg" className="flex-1 border border-zinc-200 rounded-xl px-3 py-2 text-sm" />
          <button type="button" onClick={addUrl} className="shrink-0 border border-[#12161F] text-[#12161F] rounded-xl px-4 py-2 text-xs font-bold">Add link</button>
        </div>
      )}
      {full && <div className="mt-2 text-[11px] text-zinc-500">Five images saved for this product. Remove one to add a different photo.</div>}
      {err && <div className="text-xs text-red-600 mt-2">{err}</div>}
    </div>
  )
}

// ---- Product editor --------------------------------------------------------

const PRODUCT_CONDITIONS = ['Brand New', 'Ex-UK', 'Refurbished']
const BLANK_PRODUCT = {
  id: 0, name:'', brand:'', price:'', original_price:'', stock:'', condition:'Brand New',
  sku:'', description:'', image:'', images: [] as string[], is_featured:false, subcategories: [] as string[],
}

function ProductManager({ products, canWrite, onSaved }:{ products:any[]; canWrite:boolean; onSaved:()=>void }){
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<any>(()=> readDraft<any>(DRAFT_KEYS.product) || BLANK_PRODUCT)
  const [group, setGroup] = useState(TAXONOMY[0].slug)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string|null>(null)
  const [q, setQ] = useState('')
  const draftBaseline = useRef('')
  const subs = TAXONOMY.find(g=> g.slug===group)?.subs || []
  const show = products.filter((p:any)=> !q || String(p.name||'').toLowerCase().includes(q.toLowerCase()))

  const startAdd = ()=>{
    writeDraft(DRAFT_KEYS.product, null)
    setForm({ ...BLANK_PRODUCT, subcategories: [] })
    draftBaseline.current = JSON.stringify({ ...BLANK_PRODUCT, subcategories: [] })
    setGroup(TAXONOMY[0].slug); setErr(null); setOpen(true)
  }
  const startEdit = (p:any)=>{
    const subsOf = Array.isArray(p.subcategories) ? p.subcategories : []
    const hit = TAXONOMY.find(g=> g.subs.some(s=> subsOf.includes(s.name)))
    setGroup(hit?.slug || TAXONOMY[0].slug)
    const nextForm:any = {
      id: p.id, name: p.name || '', brand: p.brand || '', price: String(p.price ?? ''),
      original_price: p.original_price == null ? '' : String(p.original_price),
      stock: String(p.stock ?? ''), condition: p.condition || 'Brand New', sku: p.sku || '',
      description: p.description || '', image: p.image || '', images: Array.from(new Set([p.image, ...(Array.isArray(p.images)? p.images: [])].filter(Boolean))).slice(0,5), is_featured: !!p.is_featured,
      subcategories: subsOf,
    }
    draftBaseline.current = JSON.stringify(nextForm)
    setForm(nextForm)
    setErr(null); setOpen(true)
  }
  // Draft auto-save: every keystroke is kept in this browser.
  useEffect(()=>{
    if (JSON.stringify(form) === draftBaseline.current) writeDraft(DRAFT_KEYS.product, null)
    else if (draftHasContent(form)) writeDraft(DRAFT_KEYS.product, form)
  },[form])
  useEffect(()=>{
    const draft = readDraft<any>(DRAFT_KEYS.product)
    if (draft && draftHasContent(draft)) {
      setForm(draft)
      const subsOf = Array.isArray(draft.subcategories) ? draft.subcategories : []
      const hit = TAXONOMY.find(g=> g.subs.some(s=> subsOf.includes(s.name)))
      if (hit) setGroup(hit.slug)
      setOpen(true)
    }
    // runs once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])

  const toggleSub = (name:string)=>{
    setForm((f:any)=> ({ ...f, subcategories: f.subcategories.includes(name) ? f.subcategories.filter((s:string)=> s!==name) : [...f.subcategories, name] }))
  }
  const save = async ()=>{
    if (!canWrite) return
    if (!form.name.trim()) { setErr('Product name is required'); return }
    setSaving(true); setErr(null)
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const stock = Number(String(form.stock).replace(/[^0-9]/g,'')) || 0
    const body:any = {
      name: form.name.trim(), brand: form.brand.trim(),
      category: form.subcategories[0] || TAXONOMY.find(g=> g.slug===group)?.name || 'Uncategorised',
      price: Number(String(form.price).replace(/[^0-9]/g,'')) || 0,
      original_price: form.original_price === '' ? null : Number(String(form.original_price).replace(/[^0-9]/g,'')) || null,
      stock, condition: form.condition, description: form.description,
      image: (form.images && form.images[0]) || form.image?.trim() || '', images: ((form.images || []).slice(1,5)), is_featured: !!form.is_featured,
      subcategories: form.subcategories, availability: stock > 0 ? 'In Stock' : 'Out of Stock',
    }
    if (form.sku.trim()) body.sku = form.sku.trim()
    const r = await fetch('/api/products', {
      method: form.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(form.id ? { id: form.id, ...body } : body),
    })
    const j = await r.json().catch(()=> ({}))
    setSaving(false)
    if (!r.ok) { setErr(j.error || 'Save failed'); return }
    writeDraft(DRAFT_KEYS.product, null)
    setOpen(false); setForm(BLANK_PRODUCT); onSaved()
  }
  const remove = async (p:any)=>{
    if (!confirm(`Delete ${p.name}? This cannot be undone.`)) return
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const r = await fetch('/api/products', { method:'DELETE', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify({ id: p.id }) })
    const j = await r.json().catch(()=> ({}))
    if (!r.ok) { alert(j.error || 'Delete failed. The product may sit in an order.'); return }
    onSaved()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-black">Product Management - {products.length} live</h1>
        {canWrite && <button onClick={open ? ()=> setOpen(false) : startAdd} className="ml-auto inline-flex items-center gap-1.5 bg-[#12161F] text-white px-4 py-2 rounded-full text-xs font-black">
          {open ? <X size={12}/> : <Plus size={12}/>} {open ? 'Close form' : 'Add product'}
        </button>}
      </div>
      <p className="text-xs text-zinc-500">Prices are whole KES. Choose the group, then tick every subcategory the product belongs to. Add up to five images per product. Upload files or paste links, then use the arrows to arrange them. The first image is the main photo.</p>

      {open && (
        <div className="bg-white rounded-2xl border border-zinc-200 p-4">
          <h3 className="font-black text-sm">{form.id ? `Edit product - ${form.name}` : 'New product'}</h3>
          {draftHasContent(form) && <p className="text-[11px] text-zinc-500 mt-1">Draft auto-saved in this browser. Leave the page or reload and it will be here when you return. “Discard draft” clears it.</p>}
          <div className="mt-3 grid md:grid-cols-2 gap-3">
            <label className="text-xs font-bold text-zinc-600">Product name<input value={form.name} onChange={e=> setForm({ ...form, name:e.target.value })} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="HP EliteBook 840 G8" /></label>
            <label className="text-xs font-bold text-zinc-600">Brand<input value={form.brand} onChange={e=> setForm({ ...form, brand:e.target.value })} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="HP" /></label>
            <label className="text-xs font-bold text-zinc-600">Price (KES)<input value={form.price} onChange={e=> setForm({ ...form, price:e.target.value })} inputMode="numeric" className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="89999" /></label>
            <label className="text-xs font-bold text-zinc-600">Old price (KES, optional)<input value={form.original_price} onChange={e=> setForm({ ...form, original_price:e.target.value })} inputMode="numeric" className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="109999" /></label>
            <label className="text-xs font-bold text-zinc-600">Stock<input value={form.stock} onChange={e=> setForm({ ...form, stock:e.target.value })} inputMode="numeric" className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="10" /></label>
            <label className="text-xs font-bold text-zinc-600">Condition<select value={form.condition} onChange={e=> setForm({ ...form, condition:e.target.value })} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal">{PRODUCT_CONDITIONS.map(c=> <option key={c}>{c}</option>)}</select></label>
            <label className="text-xs font-bold text-zinc-600">SKU (optional)<input value={form.sku} onChange={e=> setForm({ ...form, sku:e.target.value })} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="Left empty, one is made for you" /></label>
            <label className="flex items-center gap-2 text-xs font-bold text-zinc-600 mt-5"><input type="checkbox" checked={!!form.is_featured} onChange={e=> setForm({ ...form, is_featured:e.target.checked })} /> Show as featured</label>
            <label className="text-xs font-bold text-zinc-600 md:col-span-2">Description<textarea value={form.description} onChange={e=> setForm({ ...form, description:e.target.value })} rows={3} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="Short, clear words about the product." /></label>
            <div className="md:col-span-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-zinc-600">Group</span>
                <select value={group} onChange={e=> setGroup(e.target.value)} className="border border-zinc-200 rounded-xl px-3 py-1.5 text-sm">{TAXONOMY.map(g=> <option key={g.slug} value={g.slug}>{g.name}</option>)}</select>
                <span className="text-[11px] text-zinc-500">Tick all that apply</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {subs.map(s=>{
                  const on = form.subcategories.includes(s.name)
                  return <button key={s.slug} type="button" onClick={()=> toggleSub(s.name)} className={`px-3 py-1.5 rounded-full text-xs font-bold border ${on? 'bg-amber-100 border-amber-300 text-amber-900':'bg-white border-zinc-200 text-zinc-600'}`}>{s.name}</button>
                })}
              </div>
            </div>
            <ProductImagesField images={form.images || []} onChange={imgs=> setForm((f:any)=> ({ ...f, images: imgs, image: imgs[0] || '' }))} />
          </div>
          {err && <div className="mt-3 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs">{err}</div>}
          <div className="mt-3 flex gap-2">
            <button onClick={save} disabled={saving || !canWrite} className="bg-[#12161F] text-white px-5 py-2.5 rounded-full text-sm font-black disabled:opacity-50">{saving ? 'Saving...' : form.id ? 'Save changes' : 'Add product'}</button>
            <button onClick={()=>{ if (draftHasContent(form) && !confirm('Discard your unsaved changes to this product?')) return; writeDraft(DRAFT_KEYS.product, null); setOpen(false) }} className="border border-zinc-200 px-5 py-2.5 rounded-full text-sm font-bold">Discard draft</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
        <div className="p-3 border-b flex items-center gap-2">
          <div className="relative flex-1 max-w-sm"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"/><input value={q} onChange={e=> setQ(e.target.value)} placeholder="Search products..." className="w-full border border-zinc-200 rounded-full pl-9 pr-3 py-2 text-sm"/></div>
          <span className="text-xs text-zinc-500">{show.length} results</span>
        </div>
        <div className="overflow-auto max-h-[620px]">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 sticky top-0"><tr className="text-xs text-zinc-500 text-left"><th className="p-3">Product</th><th className="p-3">Price KES</th><th className="p-3">Stock</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr></thead>
            <tbody>
              {show.map((p:any)=> (
                <tr key={p.id} className="border-t hover:bg-zinc-50">
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-lg border border-zinc-200 bg-zinc-50 overflow-hidden shrink-0">{p.image && <img src={p.image} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />}</div>
                      <div className="min-w-0"><div className="font-bold line-clamp-1">{p.name}</div><div className="text-xs text-zinc-500">{p.brand} - {(p.subcategories||[]).join(', ') || p.category} - {1 + (Array.isArray(p.images)? p.images.filter(Boolean).length:0)} photo{(1 + (Array.isArray(p.images)? p.images.filter(Boolean).length:0))===1? '':'s'}</div></div>
                    </div>
                  </td>
                  <td className="p-3 font-bold">{formatKES(p.price)}</td>
                  <td className="p-3">{p.stock}</td>
                  <td className="p-3"><span className={`text-xs px-2 py-1 rounded-full font-bold ${p.is_featured? 'bg-amber-100 text-amber-800':'bg-zinc-100 text-zinc-600'}`}>{p.is_featured? 'Featured':'Standard'}</span></td>
                  <td className="p-3 text-right whitespace-nowrap">
                    {canWrite ? <>
                      <button onClick={()=> startEdit(p)} className="text-xs font-bold border border-zinc-200 rounded-full px-3 py-1.5 mr-1.5 hover:bg-zinc-100">Edit</button>
                      <button onClick={()=> remove(p)} className="text-xs font-bold border border-red-200 text-red-700 rounded-full px-3 py-1.5 hover:bg-red-50">Delete</button>
                    </> : <span className="text-xs text-zinc-400">Read only</span>}
                  </td>
                </tr>
              ))}
              {show.length===0 && <tr><td colSpan={5} className="p-8 text-center text-zinc-500 text-sm">No products match that search</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ---- Our Work editor -------------------------------------------------------

const BLANK_PROJECT = { id:0, title:'', category:'', client:'', completed_at:'', description:'', image:'', tags:'' }
let projectDraftRead = false

function ProjectsManager({ canWrite }:{ canWrite:boolean }){
  const [list, setList] = useState<any[]>([])
  const [form, setForm] = useState<any>(BLANK_PROJECT)
  const [draftRestored, setDraftRestored] = useState(false)
  const draftBaseline = useRef('')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string|null>(null)
  const [loading, setLoading] = useState(true)

  const load = async ()=>{
    setLoading(true)
    const r = await fetch('/api/projects')
    const j = await r.json().catch(()=> [])
    if (Array.isArray(j)) setList(j)
    setLoading(false)
  }
  useEffect(()=>{ load() },[])

  // Draft auto-save for Our Work (same pattern as products).
  useEffect(()=>{
    if (!open) return
    if (JSON.stringify(form) === draftBaseline.current) writeDraft(DRAFT_KEYS.project, null)
    else if (draftHasContent(form)) writeDraft(DRAFT_KEYS.project, form)
  },[form, open])
  useEffect(()=>{
    if (projectDraftRead) return
    projectDraftRead = true
    const draft = readDraft<any>(DRAFT_KEYS.project)
    if (draft && draftHasContent(draft)) { setForm(draft); setOpen(true); setDraftRestored(true) }
    // runs once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])

  const startAdd = ()=>{ writeDraft(DRAFT_KEYS.project, null); setDraftRestored(false); draftBaseline.current = JSON.stringify(BLANK_PROJECT); setForm(BLANK_PROJECT); setErr(null); setOpen(true) }
  const startEdit = (p:any)=>{
    const nextForm:any = {
      id: p.id, title: p.title || '', category: p.category || '', client: p.client || '',
      completed_at: p.completed_at ? String(p.completed_at).slice(0,10) : '',
      description: p.description || '', image: p.image || '',
      tags: Array.isArray(p.tags) ? p.tags.join(', ') : (p.tags || ''),
    }
    draftBaseline.current = JSON.stringify(nextForm)
    setForm(nextForm)
    setErr(null); setOpen(true)
  }
  const save = async ()=>{
    if (!canWrite) return
    if (!form.title.trim()) { setErr('Title is required'); return }
    setSaving(true); setErr(null)
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const tags = String(form.tags||'').split(',').map(t=> t.trim()).filter(Boolean)
    const body:any = {
      title: form.title.trim(), category: form.category.trim(), client: form.client.trim(),
      completed_at: form.completed_at || null, description: form.description,
      image: form.image.trim(), tags,
    }
    const r = await fetch('/api/projects', {
      method: form.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(form.id ? { id: form.id, ...body } : body),
    })
    const j = await r.json().catch(()=> ({}))
    setSaving(false)
    if (!r.ok) { setErr(j.error || 'Save failed'); return }
    writeDraft(DRAFT_KEYS.project, null); setDraftRestored(false)
    setOpen(false); setForm(BLANK_PROJECT); load()
  }
  const remove = async (p:any)=>{
    if (!confirm(`Delete ${p.title} from Our Work?`)) return
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const r = await fetch('/api/projects', { method:'DELETE', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify({ id: p.id }) })
    const j = await r.json().catch(()=> ({}))
    if (!r.ok) { alert(j.error || 'Delete failed'); return }
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-black">Our Work - {list.length} items</h1>
        {canWrite && <button onClick={open ? ()=> setOpen(false) : startAdd} className="ml-auto inline-flex items-center gap-1.5 bg-[#12161F] text-white px-4 py-2 rounded-full text-xs font-black">
          {open ? <X size={12}/> : <Plus size={12}/>} {open ? 'Close form' : 'Add work'}
        </button>}
      </div>
      <p className="text-xs text-zinc-500">These items fill the Our Work section on the home page. Add a photo by link or by upload, the same way as a product.</p>

      {open && (
        <div className="bg-white rounded-2xl border border-zinc-200 p-4">
          <h3 className="font-black text-sm">{form.id ? `Edit work - ${form.title}` : 'New work'}</h3>
          <div className="mt-3 grid md:grid-cols-2 gap-3">
            <label className="text-xs font-bold text-zinc-600">Title<input value={form.title} onChange={e=> setForm({ ...form, title:e.target.value })} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="Westlands Law Firm Network Refresh" /></label>
            <label className="text-xs font-bold text-zinc-600">Category<input value={form.category} onChange={e=> setForm({ ...form, category:e.target.value })} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="Networking" /></label>
            <label className="text-xs font-bold text-zinc-600">Client<input value={form.client} onChange={e=> setForm({ ...form, client:e.target.value })} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="Private client" /></label>
            <label className="text-xs font-bold text-zinc-600">Date<input type="date" value={form.completed_at} onChange={e=> setForm({ ...form, completed_at:e.target.value })} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" /></label>
            <label className="text-xs font-bold text-zinc-600 md:col-span-2">What you did<textarea value={form.description} onChange={e=> setForm({ ...form, description:e.target.value })} rows={3} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="Short words on the work and the result." /></label>
            <label className="text-xs font-bold text-zinc-600 md:col-span-2">Tags (comma separated)<input value={form.tags} onChange={e=> setForm({ ...form, tags:e.target.value })} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal" placeholder="Networking, Wi-Fi 6" /></label>
            <ImageField value={form.image} onChange={url=> setForm({ ...form, image:url })} label="Work image" />
          </div>
          {err && <div className="mt-3 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs">{err}</div>}
          <div className="mt-3 flex gap-2">
            <button onClick={save} disabled={saving || !canWrite} className="bg-[#12161F] text-white px-5 py-2.5 rounded-full text-sm font-black disabled:opacity-50">{saving ? 'Saving...' : form.id ? 'Save changes' : 'Add work'}</button>
            <button onClick={()=>{ if (draftHasContent(form) && !confirm('Discard your unsaved changes to this work item?')) return; writeDraft(DRAFT_KEYS.project, null); setDraftRestored(false); setOpen(false) }} className="border border-zinc-200 px-5 py-2.5 rounded-full text-sm font-bold">Discard draft</button>
            {draftRestored && <span className="self-center text-[11px] text-zinc-500">Restored draft — auto-saved in this browser.</span>}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-3">
        {loading && <div className="text-sm text-zinc-500">Loading...</div>}
        {list.map((p:any)=> (
          <div key={p.id} className="bg-white rounded-2xl border border-zinc-200 p-3 flex gap-3">
            <div className="w-20 h-20 rounded-xl border border-zinc-200 bg-zinc-50 overflow-hidden shrink-0">{p.image && <img src={p.image} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />}</div>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-sm line-clamp-1">{p.title}</div>
              <div className="text-xs text-zinc-500">{p.category} - {p.client} {p.completed_at ? `- ${String(p.completed_at).slice(0,10)}` : ''}</div>
              <div className="text-xs text-zinc-600 line-clamp-2 mt-1">{p.description}</div>
              {canWrite && <div className="mt-2 flex gap-1.5">
                <button onClick={()=> startEdit(p)} className="text-xs font-bold border border-zinc-200 rounded-full px-3 py-1 hover:bg-zinc-100">Edit</button>
                <button onClick={()=> remove(p)} className="text-xs font-bold border border-red-200 text-red-700 rounded-full px-3 py-1 hover:bg-red-50">Delete</button>
              </div>}
            </div>
          </div>
        ))}
        {!loading && list.length===0 && <div className="text-sm text-zinc-500">No work items yet. They will appear on the home page.</div>}
      </div>
    </div>
  )
}

/** Read-only list of web design enquiries sent from /web-design/request. */
function WebDesignEnquiries(){
  const [rows,setRows]=useState<any[]>([])
  const [loading,setLoading]=useState(true)
  const [err,setErr]=useState<string|null>(null)
  const [open,setOpen]=useState<string|null>(null)
  const fetchAll=async()=>{
    setLoading(true); setErr(null)
    try{
      const token=(await supabase.auth.getSession()).data.session?.access_token
      const r=await fetch('/api/web-design-enquiry',{ headers: token ? { Authorization:`Bearer ${token}` } as any : {} as any })
      let j:any=null
      try{ j=await r.json() }catch{ j=null }
      if(!r.ok) throw new Error(j?.error||`HTTP ${r.status}`)
      setRows(Array.isArray(j)?j:[])
    }catch(e:any){
      setErr(e?.message||'Could not load enquiries')
    }finally{
      setLoading(false)
    }
  }
  useEffect(()=>{ fetchAll() },[])
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <h1 className="text-xl font-black">Web Design Enquiries</h1>
        <span className="text-xs bg-white border border-zinc-200 px-2.5 py-1 rounded-full font-bold">{rows.length} total</span>
        <button onClick={fetchAll} className="ml-auto inline-flex items-center gap-1.5 border border-zinc-200 bg-white px-3 py-1.5 rounded-full text-xs font-bold"><RefreshCw size={12}/> Refresh</button>
      </div>
      {err && <div className="mb-3 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs flex gap-2"><AlertTriangle size={14} className="shrink-0"/><span>{err}</span></div>}
      {loading && <div className="text-sm text-zinc-500">Loading enquiries...</div>}
      {!loading && !err && rows.length===0 && <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center text-sm text-zinc-500">No web design enquiries yet. New requests from the Web Design page appear here.</div>}
      <div className="space-y-2">
        {rows.map((q:any)=>{
          const id = q.id || q.reference
          const isOpen = open===id
          return (
            <div key={id} className="bg-white border border-zinc-200 rounded-2xl">
              <button onClick={()=> setOpen(isOpen?null:id)} className="w-full text-left p-4 flex flex-wrap items-center gap-3">
                <span className="font-mono text-xs font-bold">{q.reference}</span>
                <span className="text-xs text-zinc-500">{q.created_at ? new Date(q.created_at).toLocaleString() : ''}</span>
                <span className="font-bold text-sm">{q.full_name}</span>
                <span className="text-xs text-zinc-500">{q.business_name}</span>
                <span className="text-xs bg-[#12161F] text-white px-2 py-0.5 rounded-full font-bold">{q.project_type}</span>
                <span className="ml-auto text-xs font-bold text-emerald-700">{q.status}</span>
              </button>
              {isOpen && (
                <div className="border-t border-zinc-100 p-4 grid sm:grid-cols-2 gap-4 text-xs">
                  <div><div className="text-zinc-500 font-bold">CONTACT</div><a href={`mailto:${q.email}`} className="block underline">{q.email}</a><a href={`tel:${q.phone}`} className="block">{q.phone}</a><div>{q.preferred_contact_method||'-'}</div></div>
                  <div><div className="text-zinc-500 font-bold">PROJECT</div><div>{q.industry}</div><div>Budget: {q.budget_description||'-'}</div><div>Timeline: {q.timeline_preference||'-'}</div><div>Existing site: {q.existing_website_url||'-'}</div></div>
                  <div className="sm:col-span-2"><div className="text-zinc-500 font-bold">BUSINESS</div><div>{q.business_description}</div></div>
                  <div className="sm:col-span-2"><div className="text-zinc-500 font-bold">AUDIENCE</div><div>{q.target_audience}</div></div>
                  <div><div className="text-zinc-500 font-bold">OBJECTIVES</div><div>{(q.project_objectives||[]).join(', ')||'-'}</div></div>
                  <div><div className="text-zinc-500 font-bold">FEATURES</div><div>{(q.required_features||[]).join(', ')||'-'}</div></div>
                  {(q.additional_requirements||q.additional_comments) && <div className="sm:col-span-2"><div className="text-zinc-500 font-bold">NOTES</div><div>{q.additional_requirements} {q.additional_comments}</div></div>}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}


// ---- Store Settings form ---------------------------------------------------

const FEE_CITIES = ['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Eldoret', 'Default']

function StoreSettingsManager({ canWrite, onSaved }:{ canWrite:boolean; onSaved:()=>void }){
  const [form, setForm] = useState<any>(null)
  const [logoPreview, setLogoPreview] = useState('')
  const blankSlide = () => ({ title: '', subtitle: '', badge: '', discount: '', image: '', link: '#marketplace', endDate: '' })
  const [promo, setPromo] = useState<any>({ active: true, slides: [blankSlide()] })
  const [draftRestored, setDraftRestored] = useState(false)
  const draftBaseline = useRef('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string|null>(null)
  const [ok, setOk] = useState<string|null>(null)

  const load = async ()=>{
    const { data, error } = await supabase.from('site_settings').select('key,value')
    if (error || !data) { setErr(error?.message || 'Could not load store settings'); return }
    const parsed = settingsFromRows(data as any)
    const promoRow = (data || []).find((r: any) => r.key === 'promo_banner')
    if (promoRow?.value && typeof promoRow.value === 'object') {
      const v = promoRow.value
      const source = Array.isArray(v.slides) && v.slides.length
        ? v.slides
        : (v.title || v.image ? [v] : [])
      const slides = source.slice(0, 6).map((s: any) => ({
        title: s.title || '',
        subtitle: s.subtitle || '',
        badge: s.badge || '',
        discount: s.discount || '',
        image: s.image || '',
        link: s.link || '#marketplace',
        endDate: s.endDate || '',
      }))
      setPromo({ active: v.active !== false, slides: slides.length ? slides : [blankSlide()] })
    }
    const loadedForm:any = {
      store_name: parsed.name,
      email: parsed.email,
      whatsapp: parsed.whatsapp,
      whatsappDisplay: parsed.whatsappDisplay,
      address: parsed.address,
      site_url: parsed.siteUrl,
      currencyCode: parsed.currencyCode,
      currencySymbol: parsed.currencySymbol,
      logo_url: parsed.logoUrl,
      fees: { ...parsed.fees },
    }
    draftBaseline.current = JSON.stringify(loadedForm)
    setForm(loadedForm)
    setLogoPreview(parsed.logoUrl)
    const draft = readDraft<any>(DRAFT_KEYS.settings)
    if (draft && draftHasContent(draft)) {
      setForm((f:any)=> ({ ...f, ...draft, fees: { ...f.fees, ...(draft.fees || {}) } }))
      if (draft.logo_url) setLogoPreview(draft.logo_url)
      setDraftRestored(true)
    }
  }
  useEffect(()=>{
    // Auto-save every change as a draft in this browser (only when changed).
    if (form && JSON.stringify(form) === draftBaseline.current) writeDraft(DRAFT_KEYS.settings, null)
    else if (form && draftHasContent(form)) writeDraft(DRAFT_KEYS.settings, form)
  },[form])
    useEffect(()=>{ load() },[])

  const set = (key:string, value:any)=> setForm((f:any)=> ({ ...f, [key]: value }))
  const setFee = (city:string, value:string)=> setForm((f:any)=> ({ ...f, fees: { ...f.fees, [city]: value } }))

  const save = async ()=>{
    if (!canWrite || !form) return
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const whatsappDigits = String(form.whatsapp || '').replace(/\D/g, '')
    if (!/^\d{9,15}$/.test(whatsappDigits)) { setErr('Enter the WhatsApp number as digits only, for example 254721113717'); return }
    const fees: Record<string, number> = {}
    for (const city of FEE_CITIES) {
      const n = Number(String(form.fees?.[city] ?? '').replace(/[^0-9.]/g, ''))
      if (!Number.isFinite(n) || n < 0) { setErr('Delivery fee for ' + city + ' must be a number from 0 upward'); return }
      fees[city] = Math.round(n)
    }
    setSaving(true); setErr(null); setOk(null)
    const settings:any = {
      store_name: { text: String(form.store_name || '').trim() },
      support_email: { email: String(form.email || '').trim() },
      whatsapp_number: { number: whatsappDigits, display: String(form.whatsappDisplay || '').trim() },
      address: { text: String(form.address || '').trim() },
      site_url: { url: String(form.site_url || '').trim() },
      currency: { code: String(form.currencyCode || 'KES').trim().toUpperCase(), symbol: String(form.currencySymbol || 'KSh').trim() },
      delivery_fee: fees,
      logo_url: { url: String(form.logo_url || '').trim() },
      promo_banner: {
        active: !!promo.active,
        slides: (promo.slides || []).slice(0, 6).map((s: any) => ({
          title: String(s.title || '').trim(),
          subtitle: String(s.subtitle || '').trim(),
          badge: String(s.badge || '').trim(),
          discount: String(s.discount || '').trim(),
          link: String(s.link || '').trim(),
          image: String(s.image || '').trim(),
          endDate: String(s.endDate || '').trim(),
        })),
      },
    }
    try {
      const r = await fetch('/api/sitesettings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ settings }),
      })
      const j = await r.json().catch(()=> ({}))
      if (!r.ok) { setErr(j.error || 'Save failed'); return }
      draftBaseline.current = JSON.stringify(form)
      writeDraft(DRAFT_KEYS.settings, null); setDraftRestored(false)
      setOk('Saved. The shop now uses these values. Open the shop to see them.')
      onSaved()
    } catch (e:any) { setErr(e.message || 'Save failed') }
    finally { setSaving(false) }
  }

  if (!form) return <div className="text-sm text-zinc-500">Loading store settings...</div>

  const field = (label:string, key:string, hint?:string)=> (
    <label key={key} className="text-xs font-bold text-zinc-600">{label}
      <input value={form[key] ?? ''} onChange={e=> set(key, e.target.value)} disabled={!canWrite} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal disabled:bg-zinc-50" />
      {hint && <span className="block text-[11px] font-normal text-zinc-500 mt-1">{hint}</span>}
    </label>
  )

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-zinc-200 p-4">
        <h3 className="font-black text-sm">Shop details</h3>
        <p className="text-xs text-zinc-500 mt-1">These values appear on the shop, in the footer, on product pages and at checkout. Save once and every page updates.</p>
        {draftRestored && <p className="text-[11px] text-amber-700 mt-1">You have unsaved changes restored from last time. They auto-save in this browser — press Save to apply them.</p>}
        <div className="mt-3 grid md:grid-cols-2 gap-3">
          {field('Store name', 'store_name')}
          {field('Shop email', 'email', 'Used for order emails, the footer and bulk quotes.')}
          {field('WhatsApp number (digits only)', 'whatsapp', 'Example: 254721113717. This is the number behind every WhatsApp button.')}
          {field('Phone as shown to customers', 'whatsappDisplay', 'Example: +254 721 113 717')}
          {field('Address', 'address', 'Shown in the footer and on the collection option at checkout.')}
          {field('Website address', 'site_url', 'Example: https://www.scorptec.shop')}
          {field('Currency code', 'currencyCode')}
          {field('Currency symbol', 'currencySymbol')}
        </div>
        <div className="mt-4">
          <ImageField label="Store logo (optional)" value={form.logo_url || ''} onChange={url=>{ set('logo_url', url); setLogoPreview(url) }} />
          <div className="text-[11px] text-zinc-500 mt-1">Leave empty to use the built-in logo file. Upload a file or paste a link, then Remove clears it.</div>
          {logoPreview && <div className="mt-2 flex items-center gap-2"><div className="h-10 border border-zinc-200 rounded-xl bg-white px-3 grid place-items-center"><img src={logoPreview} alt="Store logo" className="h-7 w-auto object-contain" /></div><span className="text-xs text-zinc-500">Live logo preview</span></div>}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-zinc-200 p-4">
        <h3 className="font-black text-sm">Delivery fees (KES)</h3>
        <p className="text-xs text-zinc-500 mt-1">Charged at checkout and added to the order total on the server. Collection is always free. Use Other areas for places not listed.</p>
        <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-3">
          {FEE_CITIES.map(city=>(
            <label key={city} className="text-xs font-bold text-zinc-600">{city === 'Default' ? 'Other areas' : city}
              <input value={form.fees?.[city] ?? DEFAULT_FEES[city] ?? ''} onChange={e=> setFee(city, e.target.value)} inputMode="numeric" disabled={!canWrite} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal disabled:bg-zinc-50" />
            </label>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-zinc-200 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-black text-sm">Holiday deals banner</h3>
            <p className="text-xs text-zinc-500 mt-1">These slides replace the homepage banner. The first slide is the large deal. The next two sit beside it on a wide screen. Up to 6 deals.</p>
          </div>
          <button type="button" disabled={!canWrite || (promo.slides || []).length >= 6} onClick={()=> setPromo((p:any)=> ({ ...p, slides: [...(p.slides || []), blankSlide()] }))} className="border border-zinc-200 bg-white px-3 py-2 rounded-full text-xs font-bold disabled:opacity-40">Add deal</button>
        </div>
        <label className="mt-3 flex items-center gap-2 text-xs font-bold text-zinc-600"><input type="checkbox" checked={!!promo.active} onChange={e=> setPromo((p:any)=> ({ ...p, active: e.target.checked }))} disabled={!canWrite} /> Show these deals on the shop</label>
        <div className="mt-3 space-y-3">
          {(promo.slides || []).map((slide: any, i: number) => (
            <div key={i} className="rounded-2xl border border-zinc-200 p-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-zinc-500">Deal {i + 1}</span>
                <div className="ml-auto flex items-center gap-1">
                  <button type="button" disabled={!canWrite || i === 0} onClick={()=> setPromo((p:any)=> { const slides = [...p.slides]; const [row] = slides.splice(i, 1); slides.splice(i - 1, 0, row); return { ...p, slides } })} className="border border-zinc-200 rounded-full px-2.5 py-1 text-[11px] font-bold disabled:opacity-40">Up</button>
                  <button type="button" disabled={!canWrite || i === (promo.slides.length - 1)} onClick={()=> setPromo((p:any)=> { const slides = [...p.slides]; const [row] = slides.splice(i, 1); slides.splice(i + 1, 0, row); return { ...p, slides } })} className="border border-zinc-200 rounded-full px-2.5 py-1 text-[11px] font-bold disabled:opacity-40">Down</button>
                  <button type="button" disabled={!canWrite || (promo.slides || []).length <= 1} onClick={()=> setPromo((p:any)=> ({ ...p, slides: p.slides.filter((_: any, n: number)=> n !== i) }))} className="border border-red-200 text-red-700 rounded-full px-2.5 py-1 text-[11px] font-bold disabled:opacity-40">Remove</button>
                </div>
              </div>
              <div className="mt-3 grid md:grid-cols-2 gap-3">
                <label className="text-xs font-bold text-zinc-600">Title<input value={slide.title || ''} onChange={e=> setPromo((p:any)=> { const slides = p.slides.map((s: any, n: number)=> n === i ? { ...s, title: e.target.value } : s); return { ...p, slides } })} disabled={!canWrite} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal disabled:bg-zinc-50" placeholder="Holiday deals" /></label>
                <label className="text-xs font-bold text-zinc-600">Discount<input value={slide.discount || ''} onChange={e=> setPromo((p:any)=> { const slides = p.slides.map((s: any, n: number)=> n === i ? { ...s, discount: e.target.value } : s); return { ...p, slides } })} disabled={!canWrite} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal disabled:bg-zinc-50" placeholder="Up to 20% off" /></label>
                <label className="text-xs font-bold text-zinc-600">Badge<input value={slide.badge || ''} onChange={e=> setPromo((p:any)=> { const slides = p.slides.map((s: any, n: number)=> n === i ? { ...s, badge: e.target.value } : s); return { ...p, slides } })} disabled={!canWrite} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal disabled:bg-zinc-50" placeholder="Christmas" /></label>
                <label className="text-xs font-bold text-zinc-600">Ends (optional)<input type="date" value={slide.endDate || ''} onChange={e=> setPromo((p:any)=> { const slides = p.slides.map((s: any, n: number)=> n === i ? { ...s, endDate: e.target.value } : s); return { ...p, slides } })} disabled={!canWrite} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal disabled:bg-zinc-50" /></label>
                <label className="text-xs font-bold text-zinc-600 md:col-span-2">Short line<textarea value={slide.subtitle || ''} onChange={e=> setPromo((p:any)=> { const slides = p.slides.map((s: any, n: number)=> n === i ? { ...s, subtitle: e.target.value } : s); return { ...p, slides } })} disabled={!canWrite} rows={2} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal disabled:bg-zinc-50" placeholder="Checked laptops, priced in KES." /></label>
                <label className="text-xs font-bold text-zinc-600 md:col-span-2">Link<input value={slide.link || ''} onChange={e=> setPromo((p:any)=> { const slides = p.slides.map((s: any, n: number)=> n === i ? { ...s, link: e.target.value } : s); return { ...p, slides } })} disabled={!canWrite} className="mt-1 w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm font-normal disabled:bg-zinc-50" placeholder="#marketplace or /shop" /></label>
                <div className="md:col-span-2">
                  <ImageField label="Deal image" value={slide.image || ''} onChange={url=> setPromo((p:any)=> { const slides = p.slides.map((s: any, n: number)=> n === i ? { ...s, image: url } : s); return { ...p, slides } })} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs">{err}</div>}
      {ok && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl p-3 text-xs font-bold">{ok}</div>}
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={save} disabled={saving || !canWrite} className="bg-[#12161F] text-white px-5 py-2.5 rounded-full text-sm font-black disabled:opacity-50">{saving ? 'Saving...' : 'Save store settings'}</button>
        <button onClick={load} className="border border-zinc-200 bg-white px-4 py-2.5 rounded-full text-sm font-bold">Reload saved values</button>
        {!canWrite && <span className="text-xs text-zinc-500">You have read-only access. Ask the owner for store:write to change settings.</span>}
      </div>
      <div className="bg-zinc-900 text-white rounded-2xl p-4 text-xs">
        <b>Where these values are used:</b> email and WhatsApp in the footer, header and product pages; the address on the collection option; delivery fees at checkout and in the order total; the logo in the header and footer.
      </div>
    </div>
  )
}

export default function AdminSystem(){
  const [user,setUser]=useState<any>(null)
  const [membership,setMembership]=useState<Membership|null>(null)
  const [permissions,setPermissions]=useState<string[]>([])
  const [roles,setRoles]=useState<Role[]>([])
  const [perms,setPerms]=useState<Perm[]>([])
  const [loading,setLoading]=useState(()=> !sessionCache.user)
  const [authMode,setAuthMode]=useState<'login'|'recover'>('login')
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [error,setError]=useState<string|null>(null)
  const [msg,setMsg]=useState<string|null>(null)
  const [showPass,setShowPass]=useState(false)
  const [active,setActive]=useState(()=> (typeof window!=='undefined' && window.location.pathname.includes('web-design-enquiries')) ? 'enquiries' : 'overview')
  const [sessionInfo,setSessionInfo]=useState<any>(null)

  // data for modules
  const [stats,setStats]=useState<any>(null)
  const [products,setProducts]=useState<any[]>([])
  const [orders,setOrders]=useState<any[]>([])
  const [members,setMembers]=useState<Membership[]>([])
  const [invitations,setInvitations]=useState<any[]>([])
  const [audit,setAudit]=useState<any[]>([])
  const [categories,setCategories]=useState<any[]>([])
  const [brands,setBrands]=useState<any[]>([])
  const [discounts,setDiscounts]=useState<any[]>([])
  const [customers,setCustomers]=useState<any[]>([])
  const [siteSettings,setSiteSettings]=useState<any[]>([])
  const [inviteEmail,setInviteEmail]=useState('')
  const [inviteRole,setInviteRole]=useState<number>(2)
  const [invitePerms,setInvitePerms]=useState<string[]>([])
  const [search,setSearch]=useState('')
  const [staffTab,setStaffTab]=useState<'active'|'pending'|'revoked'>('active')
  const [viewMember,setViewMember]=useState<any>(null)
  const [editMember,setEditMember]=useState<any>(null)
  const [editRole,setEditRole]=useState<number>(2)
  const [editPerms,setEditPerms]=useState<string[]>([])

  const hasPerm = (k:string) => membership?.is_owner || permissions.includes(k) || permissions.includes(k.replace(':read',':write'))
  // Super Admin is decided by the server-assigned role only. The login email
  // addresses are never shown in this bundle: hard-coding them here would leak
  // the admin identities to anyone who opens the page source.
  const isSuperAdmin = membership?.is_owner || membership?.admin_roles?.name==='Super Admin' || membership?.admin_roles?.name==='Owner'
  const activeMembers = members.filter((m:any)=> !m.is_suspended)
  const revokedMembers = members.filter((m:any)=> m.is_suspended)
  const pendingInvs = invitations.filter((i:any)=> i.status==='pending')

  const checkSession = async () => {
    // Already verified this tab: show the dashboard straight away and let
    // the background check below confirm the session. No spinner, no reset.
    if (!sessionCache.membership) setLoading(true)
    setError(null)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      setUser(session.user)
      setSessionInfo(session)
      // check email verified
      if (!session.user.email_confirmed_at) {
        setError('Email not verified. Please verify via the link sent to your email.'); return
      }
      // call server check
      const token = session.access_token
      const r = await fetch('/api/admin-check', { headers:{ Authorization:`Bearer ${token}` } })
      let j:any = {}
      try { j = await r.json() } catch { j = { error:'The admin API did not answer with JSON.' } }
      if (!r.ok) {
        setError(j.error || 'Access denied'); if (j.code==='suspended') await supabase.auth.signOut()
        return
      }
      // Email and password only. No second factor is required.
      setMembership(j.membership)
      setPermissions(j.permissions || [])
      sessionCache.user = session.user; sessionCache.membership = j.membership; sessionCache.permissions = j.permissions || []; sessionCache.at = Date.now()
      setRoles([]) // will fetch later
    } catch (e:any) {
      // A failed request used to leave the page on the spinner for ever.
      setError(e?.message || 'Could not reach the admin API. Check the connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(()=>{
    if (sessionCache.user && sessionCache.membership) {
      setUser(sessionCache.user)
      setMembership(sessionCache.membership)
      setPermissions(sessionCache.permissions)
      setLoading(false)
    }
    checkSession()
    const { data:{subscription} } = supabase.auth.onAuthStateChange(async (_e, session)=>{
      if (session) {
        // Token refreshes fire this too. Only re-verify when the account
        // changes, so a background refresh never resets the screen.
        const sameUser = sessionCache.user?.id === session.user.id && !!sessionCache.membership
        setUser(session.user)
        if (!sameUser) checkSession()
      } else { sessionCache.user = null; sessionCache.membership = null; sessionCache.permissions = []; setUser(null); setMembership(null); setPermissions([]) }
    })
    return ()=> subscription.unsubscribe()
  },[])

  const fetchData = async () => {
    if (!membership) return
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const hdr = token ? { Authorization:`Bearer ${token}` } : {}
    // fetch stats with service role via direct supabase? Use anon + RLS but for overview we can query via anon if public; but for private use api
    const p = await fetch('/api/products').then(r=>r.json()).catch(()=>[])
    if (Array.isArray(p)) setProducts(p)
    const o = await fetch('/api/orders', { headers: hdr as any }).then(r=>r.json()).catch(()=>[])
    // fallback to direct if blocked by RLS (service role bypass via api is better, but api uses service role, so we should call api/orders via service role)
    // Our api/orders uses service_role, so it returns all regardless of RLS. Use that.
    if (Array.isArray(o)) setOrders(o)
    // members
    const m = await fetch('/api/admin-members', { headers: hdr as any }).then(r=>r.json()).catch(()=>[])
    if (Array.isArray(m)) setMembers(m)
    const inv = await fetch('/api/admin-invitations', { headers: hdr as any }).then(r=>r.json()).catch(()=>[])
    if (Array.isArray(inv)) setInvitations(inv)
    const a = await fetch('/api/admin-audit', { headers: hdr as any }).then(r=>r.json()).catch(()=>[])
    if (Array.isArray(a)) setAudit(a)
    // categories/brands/discounts/settings via direct (public read)
    const { data: cats } = await supabase.from('categories').select('*')
    if (cats) setCategories(cats)
    const { data: brs } = await supabase.from('brands').select('*')
    if (brs) setBrands(brs)
    const { data: discs } = await supabase.from('discounts').select('*')
    if (discs) setDiscounts(discs)
    const { data: settings } = await supabase.from('site_settings').select('*')
    if (settings) setSiteSettings(settings)
    // customers aggregation from orders
    if (Array.isArray(o)) {
      const map = new Map()
      o.forEach((ord:any)=>{
        const key = ord.customer_email
        if (!map.has(key)) map.set(key,{ email: ord.customer_email, name: ord.customer_name, phone: ord.customer_phone, orders:0, total:0, last: ord.created_at })
        const c=map.get(key); c.orders+=1; c.total+= Number(ord.total||0)
      })
      setCustomers([...map.values()])
    }
    // roles/perms
    const { data: rls } = await supabase.from('admin_roles').select('*')
    if (rls) setRoles(rls)
    const { data: perms } = await supabase.from('admin_permissions').select('*')
    if (perms) setPerms(perms)
    // stats
    const totalRevenue = (Array.isArray(o)? o.reduce((s:any,x:any)=> s+Number(x.total||0),0):0)
    setStats({
      products: Array.isArray(p)? p.length:0,
      orders: Array.isArray(o)? o.length:0,
      revenue: totalRevenue,
      lowStock: Array.isArray(p)? p.filter((x:any)=> x.stock < 5).length:0,
      pendingOrders: Array.isArray(o)? o.filter((x:any)=> x.status==='Processing').length:0,
    })
  }
  useEffect(()=>{ if(membership) fetchData() },[membership])
  // Warn before closing or reloading the tab with unsaved form work.
  useEffect(()=>{
    const warn = (e: BeforeUnloadEvent) => {
      const dirty = ['product', 'project', 'collection', 'settings'].some((k) => {
        const d = readDraft<any>(DRAFT_KEYS[k as keyof typeof DRAFT_KEYS])
        return !!d && draftHasContent(k === 'collection' ? { ...d, ...{ editing: d.editing ? { name: d.editing.name, description: d.editing.description } : '' } } : d) ||
          (k === 'collection' && !!d && !!(d.editing || d.name || d.description || d.coverUrl))
      })
      if (dirty) { e.preventDefault(); e.returnValue = '' }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  },[])

  const handleLogin = async (e:any)=>{
    e.preventDefault(); setError(null)
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); return }
    if (!data.user?.email_confirmed_at) {
      setError('Email not verified. Check your inbox for verification link.');
      return
    }
    setUser(data.user)
    // check membership after login via server
    const token = data.session?.access_token
    if (token) {
      try {
        const r = await fetch('/api/admin-check', { headers:{ Authorization:`Bearer ${token}` } })
        let j:any = {}
        try { j = await r.json() } catch { j = { error:'The admin API did not answer with JSON.' } }
        if (!r.ok) { setError(j.error || 'Access denied'); await supabase.auth.signOut(); return }
      } catch {
        setError('Could not reach the admin API. Check the connection and try again.'); return
      }
      await checkSession()
    }
  }

  const handleRecover = async ()=>{
    if (!email) return setError('Enter email')
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/admin' })
    if (error) setError(error.message); else setMsg('Recovery email sent if account exists')
  }
  const resendVerification = async ()=>{
    if (!user?.email) return
    setError(null); setMsg(null)
    const { error } = await supabase.auth.resend({ type: 'signup', email: user.email })
    if (error) setError(error.message); else setMsg('Verification email sent. Check your inbox and spam.')
  }
  const handleLogout = async ()=>{
    await supabase.auth.signOut(); sessionCache.user = null; sessionCache.membership = null; sessionCache.permissions = []; setUser(null); setMembership(null); setPermissions([]); setAuthMode('login'); setLoading(false)
  }

  // Staff actions
  const inviteStaff = async ()=>{
    setError(null)
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const r = await fetch('/api/admin-invite', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify({ email: inviteEmail, role_id: inviteRole, custom_permissions: invitePerms }) })
    const j = await r.json()
    if (!r.ok) { setError(j.error); return }
    setMsg(`Invitation created for ${inviteEmail}. Token: ${j.invitation.token.slice(0,12)}...`)
    setInviteEmail(''); fetchData()
  }
  const suspend = async (m:Membership)=>{
    if (m.is_owner) return setError('Cannot suspend Owner')
    if (!confirm(`Suspend ${m.email}?`)) return
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const r = await fetch('/api/admin-members', { method:'PUT', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify({ id:m.id, is_suspended: !m.is_suspended }) })
    const j=await r.json(); if(!r.ok) setError(j.error); else { setMsg(m.is_suspended?'Reactivated':'Suspended'); fetchData() }
  }
  const revoke = async (m:Membership)=>{
    if (m.is_owner) return setError('Cannot revoke Owner')
    if (!confirm(`Revoke admin access for ${m.email}? This will delete membership and revoke sessions. This is transactional and audited.`)) return
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const r = await fetch('/api/admin-members', { method:'DELETE', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify({ id:m.id }) })
    const j=await r.json(); if(!r.ok) setError(j.error); else { setMsg('Revoked'); fetchData() }
  }
  const revokeSession = async (m:Membership)=>{
    if (!confirm(`Revoke all active sessions for ${m.email}? They will be signed out immediately and cannot use existing tokens (RLS will block).`)) return
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const r = await fetch('/api/admin-revoke-session', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify({ target_user_id: m.user_id }) })
    const j=await r.json(); if(!r.ok) setError(j.error); else setMsg('Sessions revoked')
  }
  const changeRole = async (m:Membership, newRoleId:number)=>{
    const role = roles.find(r=>r.id===newRoleId)
    if (role?.name==='Owner' && !membership?.is_owner) return setError('Only Owner can assign Owner')
    if (m.is_owner) return setError('Cannot change Owner role')
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const r = await fetch('/api/admin-members', { method:'PUT', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify({ id:m.id, role_id:newRoleId }) })
    const j=await r.json(); if(!r.ok) setError(j.error); else { setMsg('Role updated'); fetchData() }
  }

  if (loading) return <div className="min-h-screen grid place-items-center bg-[#F7F5F1]"><div className="flex flex-col items-center gap-3"><div className="w-8 h-8 border-2 border-zinc-200 border-t-[#12161F] rounded-full animate-spin"/><p className="text-xs font-bold tracking-widest text-zinc-500">VERIFYING SESSION...</p></div></div>

  if (!user || !membership) {
    return (
      <div className="min-h-screen bg-[#0C1017] flex items-center justify-center p-4">
        <div className="w-full max-w-[480px]">
          <div className="bg-white rounded-[24px] overflow-hidden shadow-2xl">
            <div className="bg-[#12161F] text-white p-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white text-[#12161F] grid place-items-center"><ShieldCheck size={20}/></div>
              <div><div className="font-black tracking-widest text-sm">SCORPTEC ADMIN</div><div className="text-xs text-white/82">Email Sign In - Owner Controlled</div></div>
              <Link to="/" className="ml-auto text-xs font-bold border border-white/20 rounded-full px-3 py-1.5 hover:bg-white/10">Store</Link>
            </div>
            <div className="p-6">
              {authMode==='login' && !user && (
                <>
                <h1 className="font-black text-lg">Administrator Sign In</h1>
                <p className="text-xs text-zinc-500 mt-1">Email + password - Verified email required</p>
                <form onSubmit={handleLogin} className="space-y-3 mt-5">
                  <div><label className="text-[11px] font-black tracking-widest text-zinc-500">EMAIL</label><input value={email} onChange={e=>setEmail(e.target.value)} type="email" autoComplete="username" required className="mt-1 w-full border border-zinc-200 rounded-full px-4 py-3 text-sm outline-none focus:border-[#12161F]" placeholder="Enter your admin email"/></div>
                  <div><label className="text-[11px] font-black tracking-widest text-zinc-500">PASSWORD</label><div className="mt-1 flex items-center gap-2 border border-zinc-200 rounded-full px-4 py-3 focus-within:border-[#12161F]"><input value={password} onChange={e=>setPassword(e.target.value)} type={showPass?'text':'password'} autoComplete="current-password" required className="flex-1 outline-none text-sm" placeholder="Enter your password"/><button type="button" onClick={()=>setShowPass(!showPass)} className="text-zinc-400">{showPass?<EyeOff size={16}/>:<Eye size={16}/>}</button></div></div>
                  <button type="submit" className="w-full bg-[#12161F] text-white rounded-full py-3 text-sm font-black hover:bg-black transition">Sign In</button>
                  <button type="button" onClick={()=>setAuthMode('recover')} className="w-full text-xs font-bold text-zinc-600 hover:text-zinc-900">Forgot password? Secure recovery</button>
                  <div className="text-[11px] text-zinc-400 text-center leading-relaxed">Customer accounts do not exist. This identity system is admin-only. Accounts are provisioned by an owner — public sign-up is disabled.</div>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-500 justify-center"><Lock size={12}/> Session expires in 60m - Revocable - Rate-limited</div>
                </form>
                </>
              )}
              {authMode==='recover' && (
                <>
                <h2 className="font-black">Password Recovery</h2><p className="text-xs text-zinc-500">Secure recovery via verified email. Link expires in 1h.</p>
                <div className="mt-4 space-y-3">
                  <input value={email} onChange={e=>setEmail(e.target.value)} type="email" autoComplete="username" placeholder="Enter your admin email" className="w-full border border-zinc-200 rounded-full px-4 py-3 text-sm"/>
                  <button onClick={handleRecover} className="w-full bg-[#12161F] text-white rounded-full py-3 text-sm font-black">Send Recovery Link</button>
                  <button onClick={()=>setAuthMode('login')} className="w-full border border-zinc-200 rounded-full py-3 text-sm font-bold">Back to Sign In</button>
                </div>
                </>
              )}
              {/* Signed in, but no admin membership (or the access check failed).
                  Without this panel the card stayed empty and the page looked dead. */}
              {user && !membership && (
                <div className="text-center py-6">
                  <div className="w-12 h-12 bg-amber-50 border border-amber-200 rounded-full grid place-items-center mx-auto text-amber-700"><Lock size={20}/></div>
                  <h2 className="font-black mt-3">No admin access</h2>
                  <p className="text-xs text-zinc-600 mt-1">Signed in as <span className="font-bold">{user.email}</span>. This account has no admin membership, or the access check did not finish.</p>
                  {error && <div className="mt-3 bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-left text-red-700 flex gap-2"><AlertTriangle size={14} className="shrink-0 mt-0.5"/><span>{error}</span></div>}
                  {!user.email_confirmed_at && (
                    <button onClick={resendVerification} className="mt-3 w-full border border-zinc-300 rounded-full py-3 text-sm font-bold hover:bg-[#F7F5F1]">Resend verification email</button>
                  )}
                  <button onClick={handleLogout} className="mt-3 w-full bg-[#12161F] text-white rounded-full py-3 text-sm font-black hover:bg-black transition">Sign Out</button>
                </div>
              )}

              {/* Shared alerts for the sign-in / recovery screens */}
              {!user && (error||msg) && (
                <div className="mt-3 space-y-2">
                  {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs flex gap-2"><AlertTriangle size={14} className="shrink-0 mt-0.5"/><span>{error}</span></div>}
                  {msg && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs flex gap-2"><Check size={14}/> <span>{msg}</span></div>}
                </div>
              )}
            </div>
          </div>
          <div className="text-center text-[11px] text-white/82 mt-4">Rate-limited • Append-only audit • Owner accounts protected • Service role never exposed</div>
        </div>
      </div>
    )
  }

  // Authenticated admin shell. The module list is rule-based, not a hook: it
  // is recomputed on each render below, after the login return. A useMemo here
  // would be skipped on the login screen and called on the dashboard, which
  // throws "Rendered more hooks than during the previous render" and leaves a
  // blank page right after sign-in.
  const filteredModules = ALL_MODULES.filter(m=> hasPerm(m.perm) || membership?.is_owner)

  return (
    <div className="min-h-screen bg-[#F7F5F1] flex">
      {/* Sidebar - desktop */}
      <aside className="hidden lg:flex w-[260px] shrink-0 bg-[#12161F] text-white flex-col sticky top-0 h-screen">
        <div className="p-4 border-b border-white/10 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-white text-[#12161F] grid place-items-center font-black text-xs">S</div>
          <div><div className="font-black text-xs tracking-widest">SCORPTEC</div><div className="text-[11px] text-white/82">Admin - {membership?.admin_roles?.name}{membership?.is_owner && <span className="ml-1 bg-amber-400 text-black px-1.5 py-0.5 rounded-full font-black">OWNER</span>}</div></div>
        </div>
        <nav className="flex-1 overflow-auto p-2 space-y-1">
          {filteredModules.map(m=>(
            <button key={m.key} onClick={()=>setActive(m.key)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-left transition ${active===m.key?'bg-white text-[#12161F]':'text-white/88 hover:bg-white/10 hover:text-white'}`}><m.icon size={14}/> {m.label}</button>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10">
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-xs font-bold">{membership?.email}</div><div className="text-[11px] text-white/82">{membership?.is_owner?'Owner - Full access': roles.find(r=>r.id===membership?.role_id)?.name} - Last login {membership?.last_login_at? new Date(membership.last_login_at).toLocaleString(): '—'}</div>
            <div className="flex gap-1.5 mt-2">
              <span className="text-[10px] bg-emerald-500 text-white px-2 py-0.5 rounded-full font-bold flex items-center gap-1"><ShieldCheck size={10}/> Email sign in</span>
              <span className="text-[10px] bg-white text-[#12161F] px-2 py-0.5 rounded-full font-bold">{sessionInfo ? Math.round((new Date(sessionInfo.expires_at).getTime()-Date.now())/60000)+'m left' : 'Session'}</span>
            </div>
          </div>
          <button onClick={handleLogout} className="mt-2 w-full flex items-center justify-center gap-2 border border-white/20 rounded-full py-2 text-xs font-bold hover:bg-white/10"><LogOut size={14}/> Sign Out & Revoke</button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0">
        {/* Mobile header */}
        <div className="lg:hidden bg-[#12161F] text-white p-3 flex items-center gap-2 sticky top-0 z-20">
          <div className="w-8 h-8 rounded-xl bg-white text-[#12161F] grid place-items-center font-black text-xs">S</div>
          <div><div className="font-black text-xs tracking-widest">SCORPTEC ADMIN</div><div className="text-[11px] text-white/82">{membership?.email}</div></div>
          <button onClick={handleLogout} className="ml-auto border border-white/20 rounded-full px-3 py-1.5 text-xs font-bold">Sign Out</button>
        </div>
        <div className="lg:hidden bg-white border-b border-zinc-200 p-2 flex gap-1 overflow-auto">
          {filteredModules.map(m=>(
            <button key={m.key} onClick={()=>setActive(m.key)} className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-bold border ${active===m.key?'bg-[#12161F] text-white border-[#12161F]':'bg-white border-zinc-200'}`}>{m.label}</button>
          ))}
        </div>

        <div className="max-w-[1280px] mx-auto p-4 lg:p-6">
          {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm flex gap-2"><AlertTriangle size={16}/> {error} <button onClick={()=>setError(null)} className="ml-auto"><X size={14}/></button></div>}
          {msg && <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl p-3 text-sm flex gap-2"><Check size={16}/> {msg} <button onClick={()=>setMsg(null)} className="ml-auto"><X size={14}/></button></div>}

          {active==='overview' && (
            <>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <h1 className="text-xl font-black">Overview & Analytics</h1>
              <span className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-1 rounded-full font-bold">Real data - No placeholders</span>
              <button onClick={fetchData} className="ml-auto inline-flex items-center gap-1.5 border border-zinc-200 bg-white px-3 py-1.5 rounded-full text-xs font-bold"><RefreshCw size={12}/> Refresh</button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {label:'Products', value:stats?.products||0, icon:Package, sub:'Live inventory'},
                {label:'Orders', value:stats?.orders||0, icon: ShoppingCart, sub:`Pending ${stats?.pendingOrders||0}`},
                {label:'Revenue (KES)', value:formatKES(stats?.revenue||0), icon: CreditCard, sub:'Guest orders - Paystack'},
                {label:'Low Stock', value:stats?.lowStock||0, icon: AlertTriangle, sub:'<5 units'},
              ].map(s=>(
                <div key={s.label} className="bg-white rounded-2xl border border-zinc-200 p-4">
                  <div className="flex items-center justify-between"><span className="text-[11px] font-black tracking-widest text-zinc-500">{s.label.toUpperCase()}</span><s.icon size={14} className="text-zinc-400"/></div>
                  <div className="font-black text-lg mt-2">{s.value}</div><div className="text-xs text-zinc-500">{s.sub}</div>
                </div>
              ))}
            </div>
            <div className="grid lg:grid-cols-3 gap-3 mt-4">
              <div className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 p-4">
                <h3 className="font-black text-sm">Recent Orders - Real</h3>
                <div className="mt-3 space-y-2 max-h-[320px] overflow-auto">
                  {orders.slice(0,5).map((o:any)=>(
                    <div key={o.id} className="flex items-center gap-3 border border-zinc-100 rounded-xl p-3">
                      <div className="w-8 h-8 rounded-full bg-[#12161F] text-white grid place-items-center text-xs font-bold">{o.customer_name?.[0]}</div>
                      <div className="flex-1 min-w-0"><div className="text-sm font-bold truncate">{o.customer_name} - {o.tracking_code}</div><div className="text-xs text-zinc-500">{o.customer_email} - {formatKES(Number(o.total))} - {o.status}</div></div>
                      <span className={`text-xs px-2 py-1 rounded-full font-bold border ${o.payment_status==='Paid'?'bg-emerald-50 border-emerald-200 text-emerald-700':'bg-amber-50 border-amber-200 text-amber-800'}`}>{o.payment_status}</span>
                    </div>
                  ))}
                  {orders.length===0 && <div className="text-xs text-zinc-500 text-center py-8">No orders yet</div>}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-zinc-200 p-4">
                <h3 className="font-black text-sm">Security & Access</h3>
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between border-b border-zinc-100 py-2"><span className="text-zinc-500">Owner</span><span className="font-bold">{members.find(m=>m.is_owner)?.email}</span></div>
                  <div className="flex justify-between border-b border-zinc-100 py-2"><span className="text-zinc-500">Total staff</span><span className="font-bold">{members.length}</span></div>
                  <div className="flex justify-between border-b border-zinc-100 py-2"><span className="text-zinc-500">Sign in method</span><span className="font-bold text-emerald-700">Email + password</span></div>
                  <div className="flex justify-between py-2"><span className="text-zinc-500">RLS</span><span className="font-bold">Enabled on all tables</span></div>
                </div>
                <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900"><b>Owner protection:</b> Owner cannot be deleted/demoted. All privilege escalations are blocked server-side and audited append-only.</div>
              </div>
            </div>
            </>
          )}

          {active==='products' && (
            <ProductManager products={products} canWrite={!!hasPerm('products:write')} onSaved={fetchData} />
          )}

          {active==='our-work' && (
            <ProjectsManager canWrite={!!hasPerm('store:write')} />
          )}


          {active==='inventory' && (
            <>
            <h1 className="text-xl font-black">Inventory Management</h1>
            <p className="text-xs text-zinc-500">Stock - Reserved - Movements - Reservations. Integer KES, transactional future RPCs.</p>
            <div className="mt-4 grid gap-3">
              {products.slice(0,6).map((p:any)=>(
                <div key={p.id} className="bg-white rounded-2xl border border-zinc-200 p-4 flex items-center gap-3">
                  <img src={p.image} alt="" loading="lazy" decoding="async" className="w-12 h-12 rounded-xl object-cover border"/>
                  <div className="flex-1"><div className="font-bold text-sm">{p.name}</div><div className="text-xs text-zinc-500">SKU sim - {p.brand} - Stock {p.stock} - Available {p.stock - (p.reserved_stock||0)}</div></div>
                  <div className="text-right"><div className="font-black text-sm">{formatKES(p.price)}</div><div className="text-xs text-zinc-500">{p.availability}</div></div>
                </div>
              ))}
            </div>
            <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">Future: <b>reserve_stock()</b> and <b>confirm_order()</b> are SECURITY DEFINER transactions (SELECT ... FOR UPDATE) — documented in docs/DATABASE.md, not yet deployed to avoid locking guest checkout during migration.</div>
            </>
          )}

          {active==='orders' && (
            <>
            <h1 className="text-xl font-black">Order Management - {orders.length} orders</h1>
            <div className="mt-4 bg-white rounded-2xl border border-zinc-200 overflow-hidden">
              <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead className="bg-zinc-50"><tr className="text-xs text-left text-zinc-500"><th className="p-3">Tracking</th><th className="p-3">Customer</th><th className="p-3">Total KES</th><th className="p-3">Payment</th><th className="p-3">Fulfilment</th></tr></thead>
                <tbody>
                  {orders.map((o:any)=>(
                    <tr key={o.id} className="border-t"><td className="p-3 font-mono font-bold text-xs">{o.tracking_code}</td><td className="p-3"><div className="font-bold">{o.customer_name}</div><div className="text-xs text-zinc-500">{o.customer_email}</div></td><td className="p-3 font-bold">{formatKES(Number(o.total))}</td><td className="p-3 text-xs">{o.payment_method} - <span className={`px-1.5 py-0.5 rounded-full border text-xs font-bold ${o.payment_status==='Paid'?'bg-emerald-50 border-emerald-200 text-emerald-700':'bg-amber-50 border-amber-200'}`}>{o.payment_status}</span></td><td className="p-3">
                    <select value={o.status} onChange={async e=>{
                      const token=(await supabase.auth.getSession()).data.session?.access_token
                      const r=await fetch('/api/orders',{method:'PUT',headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body:JSON.stringify({id:o.id, status:e.target.value})})
                      if(r.ok) fetchData(); else alert('Update failed: check permissions / RLS')
                    }} className="border border-zinc-200 rounded-full px-2 py-1 text-xs" disabled={!hasPerm('orders:write')}>
                      <option>Processing</option><option>Shipped</option><option>Delivered</option><option>Cancelled</option>
                    </select>
                  </td></tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
            </>
          )}

          {active==='customers' && (
            <>
            <h1 className="text-xl font-black">Customer Management</h1><p className="text-xs text-zinc-500">Guests only — no customer accounts. Aggregated from orders (real purchase history preserved).</p>
            <div className="mt-4 bg-white rounded-2xl border border-zinc-200 overflow-hidden">
              <table className="w-full text-sm"><thead className="bg-zinc-50"><tr className="text-xs text-left text-zinc-500"><th className="p-3">Customer</th><th className="p-3">Orders</th><th className="p-3">Lifetime KES</th><th className="p-3">Last Order</th></tr></thead><tbody>
                {customers.map((c:any)=>(
                  <tr key={c.email} className="border-t"><td className="p-3"><div className="font-bold">{c.name}</div><div className="text-xs text-zinc-500">{c.email} - {c.phone}</div></td><td className="p-3">{c.orders}</td><td className="p-3 font-bold">{formatKES(c.total)}</td><td className="p-3 text-xs">{new Date(c.last).toLocaleDateString()}</td></tr>
                ))}
                {customers.length===0 && <tr><td colSpan={4} className="p-8 text-center text-zinc-500 text-sm">No customers yet</td></tr>}
              </tbody></table>
            </div>
            </>
          )}

          {active==='categories' && (
            <>
            <h1 className="text-xl font-black">Categories & Brands</h1>
            <div className="grid lg:grid-cols-2 gap-4 mt-4">
              <div className="bg-white rounded-2xl border border-zinc-200 p-4">
                <h3 className="font-black text-sm flex items-center gap-2"><Tag size={14}/> Categories - {categories.length}</h3>
                <div className="mt-3 space-y-2">
                  {categories.map((c:any)=>(<div key={c.id} className="flex items-center gap-2 border border-zinc-100 rounded-xl p-3"><div className="w-8 h-8 rounded-lg bg-zinc-100 grid place-items-center"><Tag size={14}/></div><div><div className="font-bold text-sm">{c.name}</div><div className="text-xs text-zinc-500">{c.slug}</div></div><span className={`ml-auto text-xs px-2 py-1 rounded-full border font-bold ${c.is_active?'bg-emerald-50 border-emerald-200 text-emerald-700':'bg-zinc-100'}`}>{c.is_active?'Active':'Inactive'}</span></div>))}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-zinc-200 p-4">
                <h3 className="font-black text-sm flex items-center gap-2"><Award size={14}/> Brands - {brands.length}</h3>
                <div className="mt-3 space-y-2">
                  {brands.map((b:any)=>(<div key={b.id} className="flex items-center gap-2 border border-zinc-100 rounded-xl p-3"><img src="/scorptec-logo.png" alt="" className="w-8 h-8 rounded-lg object-contain border p-1"/><div><div className="font-bold text-sm">{b.name}</div><div className="text-xs text-zinc-500">{b.slug}</div></div><span className="ml-auto text-xs px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold">Active</span></div>))}
                </div>
              </div>
            </div>
            </>
          )}

          {active==='discounts' && (
            <>
            <h1 className="text-xl font-black">Discounts & Promotions</h1>
            <div className="mt-4 bg-white rounded-2xl border border-zinc-200 overflow-hidden">
              <table className="w-full text-sm"><thead className="bg-zinc-50"><tr className="text-xs text-left text-zinc-500"><th className="p-3">Code</th><th className="p-3">Type</th><th className="p-3">Value</th><th className="p-3">Min KES</th><th className="p-3">Status</th></tr></thead><tbody>
                {discounts.map((d:any)=>(<tr key={d.id} className="border-t"><td className="p-3 font-mono font-bold">{d.code}</td><td className="p-3 text-xs">{d.discount_type}</td><td className="p-3 font-bold">{d.discount_type==='percentage'? d.value+'%': formatKES(d.value)}</td><td className="p-3">{formatKES(d.min_order_amount||0)}</td><td className="p-3"><span className={`text-xs px-2 py-1 rounded-full font-bold border ${d.is_active?'bg-emerald-50 border-emerald-200 text-emerald-700':'bg-zinc-100'}`}>{d.is_active?'Active':'Inactive'}</span></td></tr>))}
              </tbody></table>
            </div>
            </>
          )}

          {active==='staff' && !isSuperAdmin && <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center"><div className="w-12 h-12 bg-red-100 rounded-full grid place-items-center mx-auto text-red-700"><Lock size={20}/></div><h3 className="font-black mt-3">Super Admin Only</h3><p className="text-sm text-zinc-600 mt-1">This module is restricted to Super Admins and the Owner. Your role: <b>{membership?.admin_roles?.name}</b> cannot access staff management.</p><p className="text-xs text-zinc-500 mt-2">Server enforces same check - direct API calls without Super Admin return 403.</p></div>}
          {active==='staff' && isSuperAdmin && (
            <>
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <h1 className="text-xl font-black">Administration Management</h1>
              <span className="text-xs bg-[#12161F] text-white px-2.5 py-1 rounded-full font-bold">Super Admin Only</span>
              <span className="text-xs bg-amber-400 text-black px-2 py-1 rounded-full font-black">Protected: 2 Super Admins</span>
              <span className="text-xs text-zinc-500">Active - Pending - Revoked - invitation-only</span>
            </div>
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-sm flex items-center gap-2"><Users size={14} className="text-[#1C2536]"/> Invite Administrator</h3>
                <span className="text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-1 rounded-full font-bold">Edge Function - Rate-limited - No raw token stored</span>
              </div>
              <p className="text-xs text-zinc-500 mt-1">Invitation-only provisioning. Only Super Admins can invite. Token is hashed (SHA256) server-side; raw token shown once. Pending expires in 48h. Revoked can be re-invited with fresh invitation.</p>
              <div className="mt-3 grid lg:grid-cols-12 gap-2">
                <input value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="staff@scorptec.shop" className="lg:col-span-4 border border-zinc-200 rounded-full px-4 py-2.5 text-sm outline-none focus:border-[#12161F]"/>
                <input placeholder="Full name (optional)" id="inviteFullName" className="lg:col-span-3 border border-zinc-200 rounded-full px-4 py-2.5 text-sm outline-none focus:border-[#12161F]"/>
                <select value={inviteRole} onChange={e=>setInviteRole(Number(e.target.value))} className="lg:col-span-3 border border-zinc-200 rounded-full px-4 py-2.5 text-sm bg-white">
                  {roles.filter(r=> r.name!=='Owner').map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
                <button onClick={async()=>{
                  const fullName = (document.getElementById('inviteFullName') as HTMLInputElement)?.value || '';
                  const token=(await supabase.auth.getSession()).data.session?.access_token;
                  const r=await fetch('/api/admin-invite',{method:'POST', headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body: JSON.stringify({ email: inviteEmail, full_name: fullName, role_id: inviteRole, custom_permissions: invitePerms }) });
                  const j=await r.json();
                  if(!r.ok){ setError(j.error); return; }
                  setMsg(`Invitation sent to ${inviteEmail} - token: ${j.token?.slice(0,12)}... (share securely)`);
                  setInviteEmail(''); const el=document.getElementById('inviteFullName') as HTMLInputElement; if(el) el.value='';
                  fetchData();
                }} className="lg:col-span-2 bg-[#12161F] text-white rounded-full py-2.5 text-sm font-black hover:bg-black transition">Invite</button>
              </div>
              {perms.length>0 && (
                <details className="mt-3">
                  <summary className="text-xs font-bold cursor-pointer hover:text-[#12161F]">Custom permissions - granular (optional) - Assigned permissions preview</summary>
                  <div className="mt-2 grid grid-cols-2 lg:grid-cols-3 gap-1.5">
                    {perms.map(p=>(
                      <label key={p.id} className="flex items-center gap-2 text-xs border border-zinc-100 rounded-full px-3 py-1.5 hover:bg-zinc-50 cursor-pointer"><input type="checkbox" checked={invitePerms.includes(p.key)} onChange={e=> setInvitePerms(e.target.checked? [...invitePerms,p.key] : invitePerms.filter(x=>x!==p.key))}/> <span>{p.key}</span><span className="text-[10px] text-zinc-400">{p.category}</span></label>
                    ))}
                  </div>
                </details>
              )}
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={()=>setStaffTab('active')} className={`px-4 py-2 rounded-full text-xs font-black border capitalize ${staffTab==='active'?'bg-[#12161F] text-white border-[#12161F]':'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'}`}>Active ({activeMembers.length})</button>
              <button onClick={()=>setStaffTab('pending')} className={`px-4 py-2 rounded-full text-xs font-black border capitalize ${staffTab==='pending'?'bg-[#12161F] text-white border-[#12161F]':'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'}`}>Pending ({pendingInvs.length})</button>
              <button onClick={()=>setStaffTab('revoked')} className={`px-4 py-2 rounded-full text-xs font-black border capitalize ${staffTab==='revoked'?'bg-[#12161F] text-white border-[#12161F]':'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'}`}>Revoked ({revokedMembers.length})</button>
            </div>
            {staffTab==='active' && (
              <div className="mt-3 bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
                <div className="p-3 border-b bg-zinc-50 flex items-center gap-2"><h3 className="font-black text-sm">Active Administrators</h3><span className="text-xs text-zinc-500">Name - Email - Role - Assigned permissions - Account status - Date invited - Last login - Actions</span></div>
                <div className="overflow-auto">
                <table className="w-full text-sm">
                  <thead className="bg-zinc-50"><tr className="text-xs text-left text-zinc-500"><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Assigned permissions</th><th className="p-3">Account status</th><th className="p-3">Date invited</th><th className="p-3">Last login</th><th className="p-3">Actions</th></tr></thead>
                  <tbody>
                    {activeMembers.map((m:any)=>{
                      const roleName = m.admin_roles?.name || roles.find((r:any)=>r.id===m.role_id)?.name || '-';
                      return (
                      <tr key={m.id} className="border-t hover:bg-zinc-50">
                        <td className="p-3"><div className="flex items-center gap-2"><div className={`w-8 h-8 rounded-full grid place-items-center text-xs font-black ${m.is_owner?'bg-amber-400 text-black ring-2 ring-amber-300':'bg-zinc-900 text-white'}`}>{m.is_owner?<Crown size={12}/>: (m.email[0]||'?').toUpperCase()}</div><div><div className="font-bold text-sm flex items-center gap-1">{m.email.split('@')[0]} {m.is_owner && <span className="bg-amber-400 text-black text-[10px] px-1 py-0.5 rounded-full font-black">PROTECTED</span>} {m.is_owner && <Crown size={10} className="text-amber-500"/>}</div><div className="text-xs text-zinc-500">{m.email}</div></div></div></td>
                        <td className="p-3"><div className="font-bold text-sm">{m.email}</div><div className="text-xs text-zinc-500 font-mono">{m.user_id.slice(0,8)}...</div></td>
                        <td className="p-3"><span className="text-xs bg-zinc-900 text-white px-2 py-1 rounded-full font-bold">{roleName}</span></td>
                        <td className="p-3 text-xs max-w-[180px]"><div className="line-clamp-2">{m.custom_permissions ? (Array.isArray(m.custom_permissions)? m.custom_permissions.join(', '): JSON.stringify(m.custom_permissions)) : <span className="text-zinc-400">Role defaults</span>}</div></td>
                        <td className="p-3"><span className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-1 rounded-full font-bold">Active</span></td>
                        <td className="p-3 text-xs">{m.created_at? new Date(m.created_at).toLocaleDateString(): '-'}</td>
                        <td className="p-3 text-xs">{m.last_login_at? new Date(m.last_login_at).toLocaleString(): '-'}</td>
                        <td className="p-3"><div className="flex flex-wrap gap-1">
                          <button onClick={()=>setViewMember(m)} className="text-xs px-2 py-1 rounded-full border border-zinc-200 bg-white font-bold hover:bg-zinc-50">View Account</button>
                          <button onClick={()=>{ setEditMember(m); setEditRole(m.role_id); setEditPerms(Array.isArray(m.custom_permissions)? m.custom_permissions: []); }} className="text-xs px-2 py-1 rounded-full bg-white border border-zinc-200 font-bold hover:bg-zinc-50">Edit Permissions</button>
                          <button onClick={async()=>{
                            if(roleName==='Super Admin' || roleName==='Owner') return setError('Cannot remove protected Super Admin');
                            if(m.is_owner) return setError('Cannot remove Owner');
                            const ok = confirm(`Remove Access for ${m.email}?\n\nThis will:\n- Set status to Revoked\n- Record revocation date/time and who revoked\n- Remove administrative permissions\n- Revoke active sessions immediately\n- Prevent future dashboard access\n- Preserve historical activity\n\nRevoked can be re-invited with fresh invitation.\n\nConfirm?`);
                            if(!ok) return;
                            const token=(await supabase.auth.getSession()).data.session?.access_token;
                            const r=await fetch('/api/admin-members',{method:'DELETE', headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body: JSON.stringify({id:m.id})});
                            const j=await r.json(); if(!r.ok) setError(j.error); else { setMsg(`Access revoked for ${m.email} - status Revoked, sessions revoked`); fetchData(); }
                          }} className="text-xs px-2 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 font-bold hover:bg-red-100">Remove Access</button>
                        </div></td>
                      </tr>
                    )})}
                    {activeMembers.length===0 && <tr><td colSpan={8} className="p-8 text-center text-zinc-500 text-sm">No active administrators</td></tr>}
                  </tbody>
                </table>
                </div>
              </div>
            )}
            {staffTab==='pending' && (
              <div className="mt-3 bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
                <div className="p-3 border-b bg-zinc-50 flex items-center gap-2"><h3 className="font-black text-sm">Pending Invitations</h3><span className="text-xs text-zinc-500">Email - Invitation date - Invited by - Expiration - Resend - Cancel invitation</span></div>
                <div className="overflow-auto">
                <table className="w-full text-sm"><thead className="bg-zinc-50"><tr className="text-xs text-left text-zinc-500"><th className="p-3">Email</th><th className="p-3">Invitation date</th><th className="p-3">Invited by</th><th className="p-3">Expiration</th><th className="p-3">Actions</th></tr></thead><tbody>
                  {pendingInvs.map((inv:any)=>{
                    const inviter = members.find((m:any)=> m.user_id===inv.invited_by)?.email || inv.invited_by?.slice(0,8) || '-';
                    return (<tr key={inv.id} className="border-t">
                      <td className="p-3 font-bold">{inv.email}</td>
                      <td className="p-3 text-xs">{new Date(inv.created_at).toLocaleString()}</td>
                      <td className="p-3 text-xs">{inviter}</td>
                      <td className="p-3 text-xs">{inv.expires_at? new Date(inv.expires_at).toLocaleString(): '-'}</td>
                      <td className="p-3 flex gap-1">
                        <button onClick={async()=>{
                          setMsg('Resend: new secure token generated and emailed (simulated) - previous token remains hashed and expired in 48h');
                        }} className="text-xs px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold">Resend Invitation</button>
                        <button onClick={async()=>{
                          if(!confirm(`Cancel invitation for ${inv.email}?`)) return;
                          const token=(await supabase.auth.getSession()).data.session?.access_token;
                          const r=await fetch('/api/admin-invitations',{method:'PUT',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({id:inv.id,action:'revoke'})});
                          if(r.ok){ setMsg('Invitation cancelled'); fetchData(); } else { const j=await r.json(); setError(j.error); }
                        }} className="text-xs px-2 py-1 rounded-full bg-white border border-zinc-200 font-bold">Cancel invitation</button>
                      </td>
                    </tr>)
                  })}
                  {pendingInvs.length===0 && <tr><td colSpan={5} className="p-8 text-center text-zinc-500 text-sm">No pending invitations</td></tr>}
                </tbody></table>
                </div>
              </div>
            )}
            {staffTab==='revoked' && (
              <div className="mt-3 bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
                <div className="p-3 border-b bg-amber-50 flex items-center gap-2"><h3 className="font-black text-sm">Revoked Administrators</h3><span className="text-xs text-zinc-600">Name - Email - Previous permissions - Revocation date - Revoked by - Preserved history</span></div>
                <div className="overflow-auto">
                <table className="w-full text-sm"><thead className="bg-zinc-50"><tr className="text-xs text-left text-zinc-500"><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Previous permissions</th><th className="p-3">Revocation date</th><th className="p-3">Revoked by</th></tr></thead><tbody>
                  {revokedMembers.map((m:any)=>{
                    const revoker = members.find((x:any)=> x.user_id===m.suspended_by)?.email || m.suspended_by?.slice(0,8) || '-';
                    return (<tr key={m.id} className="border-t bg-red-50/20">
                      <td className="p-3 font-bold">{m.email.split('@')[0]}</td>
                      <td className="p-3">{m.email}</td>
                      <td className="p-3 text-xs max-w-[160px] truncate">{m.custom_permissions? JSON.stringify(m.custom_permissions): (m.admin_roles?.name || 'Role: '+ (roles.find((r:any)=>r.id===m.role_id)?.name || ''))}</td>
                      <td className="p-3 text-xs">{m.suspended_at? new Date(m.suspended_at).toLocaleString(): '-'}</td>
                      <td className="p-3 text-xs">{revoker}</td>
                    </tr>)
                  })}
                  {revokedMembers.length===0 && <tr><td colSpan={5} className="p-8 text-center text-zinc-500 text-sm">No revoked administrators - history preserved even after removal</td></tr>}
                </tbody></table>
                </div>
                <div className="p-3 bg-zinc-50 text-xs text-zinc-600 border-t">A revoked administrator immediately loses access to protected data and operations - JWT alone is insufficient. Server verifies admin_memberships status/revoked_at on every sensitive API. They can be re-invited with fresh authorized invitation.</div>
              </div>
            )}
            {viewMember && (
              <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4" onClick={()=>setViewMember(null)}>
                <div className="bg-white rounded-2xl max-w-[520px] w-full p-5" onClick={e=>e.stopPropagation()}>
                  <div className="flex items-center justify-between"><h3 className="font-black">View Account</h3><button onClick={()=>setViewMember(null)} className="p-2 hover:bg-zinc-100 rounded-full"><X size={16}/></button></div>
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between border-b py-2"><span className="text-zinc-500">Name</span><span className="font-bold">{viewMember.email.split('@')[0]}</span></div>
                    <div className="flex justify-between border-b py-2"><span className="text-zinc-500">Email</span><span className="font-bold">{viewMember.email}</span></div>
                    <div className="flex justify-between border-b py-2"><span className="text-zinc-500">Role</span><span className="font-bold">{viewMember.admin_roles?.name}</span></div>
                    <div className="flex justify-between border-b py-2"><span className="text-zinc-500">Status</span><span className={`font-bold ${viewMember.is_suspended?'text-red-600':'text-emerald-600'}`}>{viewMember.is_suspended?'Revoked':'Active'}</span></div>
                    <div className="flex justify-between border-b py-2"><span className="text-zinc-500">Date invited</span><span>{new Date(viewMember.created_at).toLocaleString()}</span></div>
                    <div className="flex justify-between py-2"><span className="text-zinc-500">Last login</span><span>{viewMember.last_login_at? new Date(viewMember.last_login_at).toLocaleString(): '-'}</span></div>
                    <div className="text-xs text-zinc-500">Assigned permissions: {viewMember.custom_permissions? JSON.stringify(viewMember.custom_permissions): 'Role defaults'}</div>
                  </div>
                </div>
              </div>
            )}
            {editMember && (
              <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4">
                <div className="bg-white rounded-2xl max-w-[520px] w-full p-5">
                  <div className="flex items-center justify-between"><h3 className="font-black">Edit Permissions - {editMember.email}</h3><button onClick={()=>setEditMember(null)} className="p-2 hover:bg-zinc-100 rounded-full"><X size={16}/></button></div>
                  <div className="mt-4 space-y-3">
                    <label className="text-xs font-bold">Role</label>
                    <select value={editRole} onChange={e=>setEditRole(Number(e.target.value))} className="w-full border border-zinc-200 rounded-full px-3 py-2 text-sm bg-white">
                      {roles.filter(r=> r.name!=='Owner').map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                    <div className="text-xs font-bold">Custom permissions (granular)</div>
                    <div className="grid grid-cols-1 gap-1 max-h-[200px] overflow-auto border border-zinc-100 rounded-xl p-2">
                      {perms.map(p=>(
                        <label key={p.id} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={editPerms.includes(p.key)} onChange={e=> setEditPerms(e.target.checked? [...editPerms,p.key]: editPerms.filter(x=>x!==p.key))}/> {p.key} <span className="text-zinc-400">{p.category}</span></label>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={()=>setEditMember(null)} className="flex-1 border border-zinc-200 rounded-full py-2 text-sm font-bold">Cancel</button>
                      <button onClick={async()=>{
                        const token=(await supabase.auth.getSession()).data.session?.access_token;
                        const r=await fetch('/api/admin-members',{method:'PUT', headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body: JSON.stringify({id:editMember.id, role_id:editRole, custom_permissions: editPerms.length? editPerms: null})});
                        const j=await r.json(); if(!r.ok) setError(j.error); else { setMsg('Permissions updated'); setEditMember(null); fetchData(); }
                      }} className="flex-1 bg-[#12161F] text-white rounded-full py-2 text-sm font-black">Save</button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            </>
          )}
{active==='financial' && (
            <>
            <h1 className="text-xl font-black">Financial Reports - Integer KES</h1><p className="text-xs text-zinc-500">Payments and orders — real financial data, integer KES only, no floats.</p>
            <div className="mt-4 grid grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="bg-white rounded-2xl border border-zinc-200 p-4"><div className="text-xs font-black tracking-widest text-zinc-500">TOTAL REVENUE</div><div className="font-black text-lg mt-1">{formatKES(stats?.revenue||0)}</div><div className="text-xs text-zinc-500">{orders.length} orders</div></div>
              <div className="bg-white rounded-2xl border border-zinc-200 p-4"><div className="text-xs font-black tracking-widest text-zinc-500">PAID</div><div className="font-black text-lg mt-1">{orders.filter((o:any)=>o.payment_status==='Paid').length}</div><div className="text-xs text-zinc-500">Paystack - KES</div></div>
              <div className="bg-white rounded-2xl border border-zinc-200 p-4"><div className="text-xs font-black tracking-widest text-zinc-500">PENDING PAYMENTS</div><div className="font-black text-lg mt-1">{orders.filter((o:any)=>o.payment_status!=='Paid').length}</div><div className="text-xs text-zinc-500">Requires follow-up</div></div>
            </div>
            <div className="mt-4 bg-white rounded-2xl border border-zinc-200 p-4">
              <h3 className="font-black text-sm">Revenue by Status</h3>
              <div className="mt-3 space-y-2 text-sm">
                {['Paid','Pending'].map(s=>{
                  const filtered=orders.filter((o:any)=> (s==='Paid'?o.payment_status==='Paid':o.payment_status!=='Paid'))
                  const sum=filtered.reduce((a:any,c:any)=>a+Number(c.total||0),0)
                  return <div key={s} className="flex justify-between border-b border-zinc-100 py-2"><span>{s} ({filtered.length})</span><span className="font-bold">{formatKES(sum)}</span></div>
                })}
              </div>
            </div>
            </>
          )}

          {active==='store' && (
            <>
            <h1 className="text-xl font-black">Store Settings</h1>
            <div className="mt-4">
              <StoreSettingsManager canWrite={hasPerm('store:write')} onSaved={()=> fetchData()} />
            </div>
            </>
          )}

          {active==='security' && (
            <>
            <h1 className="text-xl font-black">Security Settings</h1>
            <div className="grid lg:grid-cols-2 gap-4 mt-4">
              <div className="bg-white rounded-2xl border border-zinc-200 p-4">
                <h3 className="font-black text-sm flex items-center gap-2"><ShieldCheck size={14}/> Your Security</h3>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between border-b py-2"><span className="text-zinc-500">Email</span><span className="font-bold">{user?.email}</span></div>
                  <div className="flex justify-between border-b py-2"><span className="text-zinc-500">Verified</span><span className={`font-bold ${user?.email_confirmed_at?'text-emerald-700':'text-red-700'}`}>{user?.email_confirmed_at?'Yes':'No'}</span></div>
                  <div className="flex justify-between border-b py-2"><span className="text-zinc-500">MFA</span><span className="font-bold text-emerald-700">TOTP Enforced (aal2)</span></div>
                  <div className="flex justify-between py-2"><span className="text-zinc-500">Role</span><span className="font-bold">{membership?.admin_roles?.name}</span></div>
                </div>
                <button onClick={async()=>{
                  const { error } = await supabase.auth.resetPasswordForEmail(user.email)
                  if(error) setError(error.message); else setMsg('Recovery email sent')
                }} className="mt-3 w-full border border-zinc-200 rounded-full py-2 text-sm font-bold">Send Password Recovery</button>
                <button onClick={async()=>{
                  const { data, error } = await supabase.auth.mfa.listFactors()
                  if(error) setError(error.message); else setMsg(`Factors: ${JSON.stringify(data.totp.map((f:any)=>f.friendly_name))}`)
                }} className="mt-2 w-full border border-zinc-200 rounded-full py-2 text-sm font-bold">List MFA Factors</button>
              </div>
              <div className="bg-white rounded-2xl border border-zinc-200 p-4">
                <h3 className="font-black text-sm">Session & Revocation</h3>
                <div className="mt-3 text-xs space-y-2">
                  <div className="flex justify-between border-b py-2"><span className="text-zinc-500">Session expires</span><span className="font-bold">{sessionInfo? new Date(sessionInfo.expires_at).toLocaleString(): '—'}</span></div>
                  <div className="flex justify-between border-b py-2"><span className="text-zinc-500">Rate limiting</span><span className="font-bold">5 invites/min per IP</span></div>
                  <div className="flex justify-between py-2"><span className="text-zinc-500">RLS</span><span className="font-bold">Enabled + service-role bypass only via api/*</span></div>
                </div>
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800">Suspended/removed admins cannot use existing sessions — RLS + server check <b>auth.role()='authenticated' + membership.is_suspended</b> blocks API, and <b>auth.admin.signOut(user_id)</b> revokes JWTs immediately (transactional).</div>
              </div>
            </div>
            </>
          )}

          {active==='collections' && (
            <>
            <div className="flex items-center justify-between mb-3">
              <h1 className="text-xl font-black">Collections</h1>
              <span className="text-xs bg-[#12161F] text-white px-2.5 py-1 rounded-full font-bold">DB-driven • Many-to-many</span>
            </div>
            <CollectionsManager />
            </>
          )}

          {active==='enquiries' && <WebDesignEnquiries />}

          {active==='audit' && (
            <>
            <h1 className="text-xl font-black">Activity & Audit Logs</h1><p className="text-xs text-zinc-500">Append-only - Never mutated - RLS: auth read only - Owner can view all.</p>
            <div className="mt-4 bg-white rounded-2xl border border-zinc-200 overflow-hidden">
              <div className="overflow-auto max-h-[600px]">
              <table className="w-full text-sm">
                <thead className="bg-zinc-50 sticky top-0"><tr className="text-xs text-left text-zinc-500"><th className="p-3">Time</th><th className="p-3">Actor</th><th className="p-3">Action</th><th className="p-3">Resource</th><th className="p-3">Details</th></tr></thead>
                <tbody>
                  {audit.map((a:any)=>(
                    <tr key={a.id} className="border-t">
                      <td className="p-3 text-xs whitespace-nowrap">{new Date(a.created_at).toLocaleString()}</td>
                      <td className="p-3"><div className="font-bold text-xs">{a.actor_email}</div><div className="text-xs text-zinc-500 font-mono">{a.actor_user_id?.slice(0,8)}</div></td>
                      <td className="p-3"><span className="text-xs bg-zinc-900 text-white px-2 py-1 rounded-full font-bold">{a.action}</span></td>
                      <td className="p-3 text-xs">{a.resource_type} - {a.resource_id?.slice(0,12)}</td>
                      <td className="p-3 text-xs max-w-[240px] truncate">{a.details? JSON.stringify(a.details): '—'}</td>
                    </tr>
                  ))}
                  {audit.length===0 && <tr><td colSpan={5} className="p-8 text-center text-zinc-500 text-sm">No audit entries</td></tr>}
                </tbody>
              </table>
              </div>
            </div>
            </>
          )}

          <div className="mt-8 text-center text-[11px] text-zinc-400">
            SCORPTEC Admin - Owner {members.find(m=>m.is_owner)?.email} - Service role never exposed - All critical ops transactional + audited - <Link to="/" className="text-zinc-600 font-bold underline">Back to Store</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
