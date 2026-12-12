import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, BookOpen, ArrowLeft } from 'lucide-react'
import supabase from '../lib/supabase'

type Term = { id:number; term:string; full_meaning:string; explanation:string; component:string; related_terms:string; related_guide:string }

export default function Glossary(){
  const [terms,setTerms]=useState<Term[]>([])
  const [q,setQ]=useState("")
  const [activeLetter,setActiveLetter]=useState<string>("All")
  useEffect(()=>{
    supabase.from('hardware_terms').select('*').eq('is_active', true).order('term').then(({data})=>{
      if(data) setTerms(data as any)
      else setTerms([])
    })
  },[])
  const letters = ["All", ...Array.from(new Set(terms.map(t=> t.term[0].toUpperCase()))).sort()]
  const filtered = terms.filter(t=>{
    const matchesQ = !q || t.term.toLowerCase().includes(q.toLowerCase()) || t.full_meaning.toLowerCase().includes(q.toLowerCase()) || t.explanation.toLowerCase().includes(q.toLowerCase())
    const matchesLetter = activeLetter==="All" || t.term[0].toUpperCase()===activeLetter
    return matchesQ && matchesLetter
  })
  return (
    <div className="min-h-screen bg-[#F4F0E8]">
      <div className="max-w-[1000px] mx-auto px-4 lg:px-6 py-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#12161F]/60 hover:text-[#12161F]"><ArrowLeft size={14}/> Back to Shop</Link>
        <div className="mt-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white border border-[#E4DED2] grid place-items-center"><BookOpen size={18} className="text-[#1C2536]"/></div>
          <div><h1 className="text-xl font-semibold text-[#12161F]">Hardware Terminology Dictionary</h1><p className="text-sm text-[#12161F]/60">Searchable glossary — managed in Supabase • {terms.length} terms</p></div>
        </div>
        <div className="mt-5 flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative flex items-center bg-white rounded-full border border-[#E4DED2] px-3 py-2">
            <Search size={14} className="text-[#A9A296] ml-1"/>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search DDR5, NVMe, VRAM..." className="flex-1 bg-transparent px-2 py-1 text-sm outline-none" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {letters.map(l=>(
            <button key={l} onClick={()=>setActiveLetter(l)} className={`px-3 py-1.5 rounded-full text-xs font-medium border ${activeLetter===l?'bg-[#1C2536] text-white border-[#1C2536]':'bg-white border-[#E4DED2] text-[#12161F]/70 hover:border-[#A9A296]'}`}>{l}</button>
          ))}
        </div>
        <div className="mt-6 grid gap-3">
          {filtered.map(t=>(
            <div key={t.id} className="bg-white rounded-2xl border border-[#E4DED2] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-[#12161F]">{t.term} <span className="text-xs font-normal text-[#12161F]/60">— {t.full_meaning}</span></div>
                  <div className="text-sm text-[#12161F]/70 mt-1 leading-relaxed">{t.explanation}</div>
                </div>
                <span className="text-xs bg-[#F4F0E8] border border-[#E4DED2] px-2 py-1 rounded-full">{t.component}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="text-[#A9A296]">Related:</span>
                {t.related_terms.split(',').map(s=> s.trim()).map(s=> <span key={s} className="px-2 py-1 rounded-full bg-white border border-[#E4DED2]">{s}</span>)}
                {t.related_guide && <span className="ml-2 text-[#1C2536]">Guide: {t.related_guide}</span>}
              </div>
            </div>
          ))}
          {filtered.length===0 && <div className="bg-white rounded-2xl border border-[#E4DED2] p-8 text-center text-sm text-[#12161F]/60">No terms found for “{q}”</div>}
        </div>
      </div>
    </div>
  )
}
