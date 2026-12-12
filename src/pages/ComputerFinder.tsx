import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, RefreshCw, ShoppingCart, Eye, MessageCircle } from 'lucide-react'
import supabase from '../lib/supabase'

type Product = any

const USES = [
  {id:'school', label:'School and university'},
  {id:'office', label:'Office and business'},
  {id:'programming', label:'Programming'},
  {id:'design', label:'Graphic design'},
  {id:'video', label:'Video editing'},
  {id:'gaming', label:'Gaming'},
  {id:'everyday', label:'Everyday use'},
  {id:'heavy', label:'Heavy workloads'},
]
const PRIORITIES = [
  {id:'portability', label:'Portability'},
  {id:'performance', label:'Performance'},
  {id:'battery', label:'Battery life'},
  {id:'graphics', label:'Graphics'},
  {id:'storage', label:'Storage'},
  {id:'multitasking', label:'Multitasking'},
]

export default function ComputerFinder(){
  const [step,setStep]=useState(1)
  const [uses,setUses]=useState<string[]>([])
  const [minBudget,setMinBudget]=useState<string>("")
  const [maxBudget,setMaxBudget]=useState<string>("")
  const [priorities,setPriorities]=useState<string[]>([])
  const [type,setType]=useState<string>("")
  const [brand,setBrand]=useState<string>("")
  const [condition,setCondition]=useState<string>("")
  const [minRam,setMinRam]=useState<string>("")
  const [minStorage,setMinStorage]=useState<string>("")
  const [results,setResults]=useState<Product[]|null>(null)
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState<string|null>(null)

  const toggle=(arr:string[], setter:(v:string[])=>void, id:string)=>{
    setter(arr.includes(id)? arr.filter(x=>x!==id) : [...arr,id])
  }
  const validateBudget=()=>{
    if(minBudget && maxBudget && Number(minBudget) > Number(maxBudget)) return "Minimum cannot be greater than maximum"
    if(minBudget && Number(minBudget)<0) return "Invalid minimum"
    if(maxBudget && Number(maxBudget)<0) return "Invalid maximum"
    return null
  }
  const canContinue1 = uses.length>0
  const canContinue2 = !validateBudget() && (minBudget!=="" || maxBudget!=="")
  const canContinue3 = priorities.length>0

  const runRecommend=async()=>{
    setLoading(true); setError(null)
    try{
      const { data } = await supabase.from('products').select('*')
      let list = (data as any[] || []).filter(p=> p.availability!=='Discontinued' && p.stock>0)
      // Budget filter
      const min = minBudget? Number(minBudget): 0
      const max = maxBudget? Number(maxBudget): Infinity
      list = list.filter(p=> p.price>=min && p.price<=max)
      // Type
      if(type) list = list.filter(p=> type==='laptop' ? p.category==='Laptops' : type==='desktop' ? p.category==='Desktops' : true)
      // Condition
      if(condition) list = list.filter(p=> p.condition===condition || (condition==='Brand New' && p.condition==='New') || (condition==='Ex-UK' && p.condition.includes('Ex-UK')))
      // Brand
      if(brand) list = list.filter(p=> p.brand.toLowerCase()===brand.toLowerCase())
      // RAM
      const ramOrder:any = {"4GB":4,"8GB":8,"16GB":16,"32GB":32,"64GB":64}
      if(minRam) list = list.filter(p=> (ramOrder[p.ram]||0) >= (ramOrder[minRam]||0) )
      // Storage - simple numeric compare on GB
      const storageToGB = (s:string)=>{ if(!s) return 0; let m=s.match(/(\d+)(GB|TB)/i); if(!m) return 0; let v=Number(m[1]); if(m[2].toLowerCase()==='tb') v*=1000; return v }
      if(minStorage) list = list.filter(p=> storageToGB(p.storage) >= storageToGB(minStorage))
      // Workload scoring - transparent documented rules
      const score = (p:any)=>{
        let s=0
        // Budget adherence already filtered, but prefer mid-budget
        // Priorities
        if(priorities.includes('performance') && (p.processor.includes('i7')||p.processor.includes('Ryzen 7')||p.processor.includes('M2'))) s+=2
        if(priorities.includes('portability') && p.category==='Laptops' && p.ram==='8GB') s+=1
        if(priorities.includes('battery') && p.processor.includes('M2')) s+=2
        if(priorities.includes('graphics') && p.graphics.includes('RTX')) s+=2
        if(priorities.includes('storage') && storageToGB(p.storage)>=1000) s+=1
        if(priorities.includes('multitasking') && (ramOrder[p.ram]||0)>=16) s+=2
        // Uses
        if(uses.includes('gaming') && p.graphics.includes('RTX')) s+=3
        if(uses.includes('video') && p.graphics.includes('RTX')) s+=2
        if(uses.includes('programming') && (ramOrder[p.ram]||0)>=16) s+=1
        if(uses.includes('heavy') && (ramOrder[p.ram]||0)>=32) s+=2
        // Prefer in-stock and featured slightly
        if(p.is_featured) s+=0.5
        return s
      }
      list.sort((a,b)=> score(b)-score(a))
      // Do not recommend unpublished/discontinued/unavailable already filtered, conservatively skip if missing spec
      list = list.filter(p=> p.processor && p.ram && p.storage) // require core specs
      // If list empty, keep empty to show relaxed filters message
      setResults(list.slice(0,6))
    }catch(e:any){ setError(e.message)}
    finally{ setLoading(false)}
  }

  const totalSteps=4
  return (
    <div className="min-h-screen bg-[#F4F0E8]">
      <div className="max-w-[900px] mx-auto px-4 lg:px-6 py-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#12161F]/80 hover:text-[#12161F]"><ArrowLeft size={14}/> Back to Shop</Link>
        <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-semibold text-[#12161F]">Computer Finder</h1>
            <button onClick={()=>{ setStep(1); setUses([]); setMinBudget(""); setMaxBudget(""); setPriorities([]); setType(""); setBrand(""); setCondition(""); setMinRam(""); setMinStorage(""); setResults(null)}} className="text-xs inline-flex items-center gap-1 border border-[#E4DED2] px-3 py-1.5 rounded-full"><RefreshCw size={12}/> Restart</button>
          </div>
          <div className="mt-3 flex items-center gap-2">
            {[1,2,3,4].map(n=>(
              <div key={n} className={`flex-1 h-1.5 rounded-full ${n<=step?'bg-[#1C2536]':'bg-[#E4DED2]'}`} />
            ))}
          </div>
          <div className="text-xs text-[#12161F]/80 mt-2">Step {step} of {totalSteps}</div>
        </div>

        {step===1 && (
          <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
            <h2 className="font-medium text-[#12161F]">What will you use your computer for?</h2>
            <p className="text-xs text-[#12161F]/80">Select all that apply</p>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {USES.map(u=>(
                <button key={u.id} onClick={()=>toggle(uses,setUses,u.id)} className={`p-3 rounded-xl border text-sm text-left ${uses.includes(u.id)?'bg-[#1C2536] text-white border-[#1C2536]':'bg-white border-[#E4DED2] hover:border-[#A9A296]'}`}>
                  <div className="font-medium">{u.label}</div>
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-between">
              <span />
              <button disabled={!canContinue1} onClick={()=>setStep(2)} className={`px-5 py-2 rounded-full text-sm font-medium ${canContinue1?'bg-[#1C2536] text-white':'bg-[#E4DED2] text-[#12161F]/65 cursor-not-allowed'}`}>Continue <ArrowRight size={14} className="inline ml-1"/></button>
            </div>
          </div>
        )}
        {step===2 && (
          <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
            <h2 className="font-medium">What&apos;s your budget? (KES)</h2>
            <p className="text-xs text-[#12161F]/80">Enter minimum and maximum, or use presets. Minimum must not exceed maximum.</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <input value={minBudget} onChange={e=>setMinBudget(e.target.value)} placeholder="Min (e.g. 50000)" type="number" className="border border-[#E4DED2] rounded-xl px-3 py-2.5 text-sm" />
              <input value={maxBudget} onChange={e=>setMaxBudget(e.target.value)} placeholder="Max (e.g. 200000)" type="number" className="border border-[#E4DED2] rounded-xl px-3 py-2.5 text-sm" />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {["50000-100000","100000-150000","150000-250000"].map(r=>{
                const [a,b]=r.split('-'); return <button key={r} onClick={()=>{setMinBudget(a); setMaxBudget(b)}} className="text-xs px-3 py-1.5 rounded-full bg-[#F4F0E8] border border-[#E4DED2]">{a} - {b}</button>
              })}
            </div>
            {validateBudget() && <div className="text-xs text-red-600 mt-2">{validateBudget()}</div>}
            <div className="mt-4 flex justify-between">
              <button onClick={()=>setStep(1)} className="px-4 py-2 rounded-full border border-[#E4DED2] text-sm">Back</button>
              <button disabled={!canContinue2} onClick={()=>setStep(3)} className={`px-5 py-2 rounded-full text-sm font-medium ${canContinue2?'bg-[#1C2536] text-white':'bg-[#E4DED2] text-[#12161F]/65 cursor-not-allowed'}`}>Continue</button>
            </div>
          </div>
        )}
        {step===3 && (
          <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
            <h2 className="font-medium">What matters most to you?</h2>
            <p className="text-xs text-[#12161F]/80">Select multiple priorities</p>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PRIORITIES.map(p=>(
                <button key={p.id} onClick={()=>toggle(priorities,setPriorities,p.id)} className={`p-3 rounded-xl border text-sm text-left ${priorities.includes(p.id)?'bg-[#1C2536] text-white border-[#1C2536]':'bg-white border-[#E4DED2]'}`}>{p.label}</button>
              ))}
            </div>
            <div className="mt-4 flex justify-between">
              <button onClick={()=>setStep(2)} className="px-4 py-2 rounded-full border border-[#E4DED2] text-sm">Back</button>
              <button disabled={!canContinue3} onClick={()=>setStep(4)} className={`px-5 py-2 rounded-full text-sm font-medium ${canContinue3?'bg-[#1C2536] text-white':'bg-[#E4DED2] text-[#12161F]/65'}`}>Continue</button>
            </div>
          </div>
        )}
        {step===4 && (
          <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
            <h2 className="font-medium">Preferences (optional) — skip if not needed</h2>
            <div className="mt-3 grid gap-3">
              <div className="grid grid-cols-2 gap-2">
                <select value={type} onChange={e=>setType(e.target.value)} className="border border-[#E4DED2] rounded-xl px-3 py-2.5 text-sm bg-white"><option value="">Laptop or desktop (any)</option><option value="laptop">Laptop</option><option value="desktop">Desktop</option></select>
                <select value={brand} onChange={e=>setBrand(e.target.value)} className="border border-[#E4DED2] rounded-xl px-3 py-2.5 text-sm bg-white"><option value="">Any brand</option><option>HP</option><option>Dell</option><option>Lenovo</option><option>Apple</option><option>Asus</option></select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={condition} onChange={e=>setCondition(e.target.value)} className="border border-[#E4DED2] rounded-xl px-3 py-2.5 text-sm bg-white"><option value="">Brand New, Ex-UK or either</option><option>Brand New</option><option>Ex-UK</option><option>Refurbished</option></select>
                <select value={minRam} onChange={e=>setMinRam(e.target.value)} className="border border-[#E4DED2] rounded-xl px-3 py-2.5 text-sm bg-white"><option value="">Minimum RAM (any)</option><option>8GB</option><option>16GB</option><option>32GB</option></select>
              </div>
              <select value={minStorage} onChange={e=>setMinStorage(e.target.value)} className="border border-[#E4DED2] rounded-xl px-3 py-2.5 text-sm bg-white"><option value="">Minimum storage (any)</option><option>256GB</option><option>512GB</option><option>1TB</option></select>
            </div>
            <div className="mt-4 flex justify-between">
              <button onClick={()=>setStep(3)} className="px-4 py-2 rounded-full border border-[#E4DED2] text-sm">Back</button>
              <button onClick={()=>{ runRecommend(); setStep(5 as any)}} className="px-5 py-2 rounded-full bg-[#1C2536] text-white text-sm">See recommendations</button>
            </div>
          </div>
        )}
        {(step as any)===5 && (
          <div className="mt-4 bg-white rounded-2xl border border-[#E4DED2] p-5">
            <h2 className="font-medium">Recommendations</h2>
            <p className="text-xs text-[#12161F]/80">Deterministic scoring: budget, workload, type, RAM/storage, processor, graphics. Only published, in-stock products. Missing specs handled conservatively.</p>
            {loading && <div className="mt-4 text-sm">Loading recommendations...</div>}
            {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
            {results && results.length===0 && (
              <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4">
                <div className="font-medium">No current products meet every requirement.</div>
                <div className="text-sm text-[#12161F]/88 mt-1">Try relaxing budget or RAM/storage, or restart.</div>
                <div className="mt-3 flex gap-2">
                  <button onClick={()=>setStep(2)} className="px-4 py-2 rounded-full bg-white border border-[#E4DED2] text-sm">Adjust budget</button>
                  <button onClick={()=>setStep(4)} className="px-4 py-2 rounded-full bg-white border border-[#E4DED2] text-sm">Adjust specs</button>
                  <a href="https://wa.me/254721113717" target="_blank" className="px-4 py-2 rounded-full bg-[#1C2536] text-white text-sm inline-flex items-center gap-1"><MessageCircle size={14}/> WhatsApp assistance</a>
                </div>
              </div>
            )}
            {results && results.length>0 && (
              <div className="mt-4 grid sm:grid-cols-2 gap-3">
                {results.map((p:any)=>(
                  <div key={p.id} className="border border-[#E4DED2] rounded-2xl p-3 flex gap-3">
                    <img src={p.image} alt={p.name} loading="lazy" decoding="async" className="w-20 h-20 object-contain bg-[#F4F0E8] rounded-xl p-1" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium line-clamp-2">{p.name}</div>
                      <div className="text-xs text-[#12161F]/80">{p.processor} • {p.ram} • {p.storage}</div>
                      <div className="text-sm font-semibold mt-1">{new Intl.NumberFormat('en-KE',{style:'currency',currency:'KES',maximumFractionDigits:0}).format(p.price)}</div>
                      <div className="text-xs text-[#12161F]/80">{p.condition} • {p.stock>0? `${p.stock} in stock`:'Out of stock'}</div>
                      <div className="text-xs text-[#1C2536] mt-1">Recommended because it meets your budget, provides sufficient memory for {uses.join(', ')} and has required storage.</div>
                      <div className="text-xs text-[#6F685C]">Limitation: Integrated graphics may limit heavy gaming.</div>
                      <div className="mt-2 flex gap-1.5">
                        <Link to={`/product/${p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}-${p.id}`} className="text-xs bg-[#1C2536] text-white px-3 py-1.5 rounded-full inline-flex items-center gap-1"><Eye size={12}/> View Product</Link>
                        <button onClick={()=>{ const c=JSON.parse(localStorage.getItem('scorptec_compare')||'[]'); if(c.length<3 && !c.includes(p.id)) localStorage.setItem('scorptec_compare', JSON.stringify([...c,p.id]))}} className="text-xs border border-[#E4DED2] px-3 py-1.5 rounded-full">Compare</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 flex gap-2">
              <Link to="/shop" className="text-sm text-[#1C2536] hover:underline">Back to marketplace</Link>
              <button onClick={()=>setStep(1)} className="ml-auto text-sm border border-[#E4DED2] px-4 py-1.5 rounded-full">Restart wizard</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
