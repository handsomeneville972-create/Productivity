import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Upload, X } from 'lucide-react'
import supabase from '../lib/supabase'

const projectTypes = ["Business Website","E-commerce Website","Landing Page","Corporate or Institutional Website","Website Redesign","Custom Web Application","Not Sure Yet"]
const objectivesList = ["Establish an online presence","Generate enquiries","Sell products online","Accept online payments","Showcase services or projects","Allow bookings","Share information","Improve an existing digital presence","Other"]
const featuresList = ["Product catalogue","Shopping cart and checkout","Online payment integration","Booking or appointment system","Contact forms","Enquiry management","CMS/content editing","Customer accounts","Administrative dashboard","Blog or articles","Search functionality","Analytics integration","SEO support","Multilingual content","API or third-party integration","Custom functionality","Not sure yet"]
const timelines = ["As soon as practical","Within one month","Within one to three months","Flexible / no fixed deadline","Not sure yet"]

export default function WebDesignRequest(){
  const navigate = useNavigate()
  const [step,setStep]=useState(1)
  const [form,setForm]=useState<any>(()=>{ const saved=sessionStorage.getItem('wd_draft'); return saved? JSON.parse(saved): {projectType:'',projectTypeNotes:'',existingWebsiteUrl:'',customAppDescription:'',businessName:'',industry:'',businessDescription:'',targetAudience:'',objectives:[],objectivesNotes:'',features:[],additionalRequirements:'',budgetDescription:'',budgetNotSure:false,timelinePreference:'',referenceUrls:[''],referenceNotes:'',phone:'',fullName:'',email:'',preferredContactMethod:'',additionalComments:'',consent:false, filesMeta:[]}})
  const [files,setFiles]=useState<File[]>([])
  const [errors,setErrors]=useState<Record<string,string>>({})
  const [submitting,setSubmitting]=useState(false)
  const [honeypot,setHoneypot]=useState('')
  const startTime = (()=>{ const s=sessionStorage.getItem('wd_start'); if(s) return Number(s); const n=Date.now(); sessionStorage.setItem('wd_start', String(n)); return n})()

  useEffect(()=>{ sessionStorage.setItem('wd_draft', JSON.stringify(form))
  },[form])
  useEffect(()=>{
    const onBeforeUnload=()=>{ sessionStorage.setItem('wd_draft', JSON.stringify(form))}
    window.addEventListener('beforeunload', onBeforeUnload)
    return ()=> window.removeEventListener('beforeunload', onBeforeUnload)
  },[form])

  const validateStep=()=>{
    const e:Record<string,string>={}
    if(step===1){
      if(!form.projectType) e.projectType='Required'
      if(form.projectType==='Website Redesign' && form.existingWebsiteUrl && !/^https?:\/\/.+/.test(form.existingWebsiteUrl)) e.existingWebsiteUrl='Must be http/https URL'
      if(form.projectType==='Custom Web Application' && !form.customAppDescription.trim()) e.customAppDescription='Required for custom apps'
    }
    if(step===2){
      if(!form.businessName.trim()) e.businessName='Required'
      if(!form.industry.trim()) e.industry='Required'
      if(!form.businessDescription.trim()) e.businessDescription='Required'
      if(!form.targetAudience.trim()) e.targetAudience='Required'
      if(!form.objectives.length) e.objectives='Select at least one'
      if(form.objectives.includes('Other') && !form.objectivesNotes.trim()) e.objectivesNotes='Required when Other selected'
    }
    if(step===3){
      if(!form.features.length) e.features='Select at least one'
      if(form.features.includes('Custom functionality') && !form.additionalRequirements.trim()) e.additionalRequirements='Please describe custom functionality'
    }
    if(step===4){
      if(form.referenceUrls.filter((u:string)=>u.trim()).length>5) e.referenceUrls='Max 5 URLs'
      form.referenceUrls.forEach((u:string,i:number)=>{ if(u.trim() && !/^https?:\/\/.+/.test(u.trim())) e[`referenceUrls_${i}`]='Must be http/https' })
    }
    if(step===5){
      if(!form.fullName.trim()) e.fullName='Required'
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email='Valid email required'
      const p=form.phone.replace(/[\s\-\(\)]/g,'')
      let norm=''
      if(p.startsWith('0')) norm='+254'+p.slice(1)
      else if(p.startsWith('+254')) norm=p
      else if(p.startsWith('254')) norm='+'+p
      else norm='+254'+p.replace(/^\+/,'')
      if(!/^\+254[17]\d{8}$/.test(norm)) e.phone='Valid Kenyan phone required'
      if(!form.consent) e.consent='Consent required'
    }
    setErrors(e)
    return Object.keys(e).length===0
  }

  const next=()=>{
    if(!validateStep()){
      const el=document.getElementById('error-summary')
      if(el) el.focus()
      return
    }
    setStep(s=> Math.min(5, s+1))
  }
  const back=()=> setStep(s=> Math.max(1, s-1))

  const submit=async()=>{
    if(!validateStep()) return
    if(honeypot) return // spam trap
    if(Date.now() - startTime < 5000){ // too fast
      await new Promise(r=> setTimeout(r, 1000))
    }
    setSubmitting(true)
    const idempotencyKey = sessionStorage.getItem('wd_idemp') || crypto.randomUUID()
    sessionStorage.setItem('wd_idemp', idempotencyKey)

    // Upload attachments straight to storage via signed URLs, then submit JSON.
    const attachmentPaths: string[] = []
    try{
      for(const file of files.slice(0,3)){
        const prep = await fetch('/api/web-design-attachment', {
          method:'POST',
          headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ fileName: file.name, contentType: file.type || 'application/octet-stream', size: file.size })
        })
        const prepJson = await prep.json()
        if(!prep.ok) throw new Error(prepJson.error || 'Could not prepare file upload')
        const { error: upErr } = await supabase.storage
          .from('web-design-attachments')
          .uploadToSignedUrl(prepJson.path, prepJson.token, file)
        if(upErr) throw new Error(`Upload failed for ${file.name}`)
        attachmentPaths.push(prepJson.path)
      }
    }catch(uploadErr:any){
      alert(uploadErr.message || 'File upload failed')
      setSubmitting(false)
      return
    }

    try{
      const r=await fetch('/api/web-design-enquiry', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ ...form, filesMeta: undefined, idempotencyKey, honeypot, attachmentPaths })
      })
      const j=await r.json()
      if(!r.ok) throw new Error(j.error || 'Submission failed')
      sessionStorage.removeItem('wd_draft')
      sessionStorage.removeItem('wd_idemp')
      sessionStorage.removeItem('wd_start')
      navigate(`/web-design/request/success?ref=${encodeURIComponent(j.reference)}`)
    }catch(e:any){ alert(e.message)}
    finally{ setSubmitting(false)}
  }

  return (
    <div className="min-h-screen bg-[#F6F7F5]">
      <div className="max-w-[800px] mx-auto px-4 lg:px-6 py-6">
        <Link to="/web-design" className="inline-flex items-center gap-2 text-sm text-[#17191C]/60 hover:text-[#17191C]"><ArrowLeft size={14}/> Back to Web Design</Link>
        <div className="mt-4 bg-white rounded-2xl border border-[#E7E9E7] p-4 flex items-center gap-3">
          <div className="flex-1 h-1.5 bg-[#E7E9E7] rounded-full overflow-hidden flex">
            {[1,2,3,4,5].map(n=> <div key={n} className={`flex-1 ${n<=step?'bg-[#123B2C]':''} transition`} />)}
          </div>
          <span className="text-xs font-medium">Step {step} of 5</span>
        </div>
        {Object.keys(errors).length>0 && <div id="error-summary" tabIndex={-1} className="mt-3 bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700" role="alert">Please correct the highlighted fields.</div>}
        <div className="mt-4 bg-white rounded-2xl border border-[#E7E9E7] p-5">
          {step===1 && (
            <div>
              <h2 className="font-medium">What are we building?</h2>
              <div className="mt-3 grid gap-2">
                {projectTypes.map(pt=>(
                  <label key={pt} className={`border rounded-xl p-3 flex items-center gap-2 cursor-pointer ${form.projectType===pt?'border-[#123B2C] bg-[#F6F7F5]':'border-[#E7E9E7] bg-white'}`}>
                    <input type="radio" name="projectType" value={pt} checked={form.projectType===pt} onChange={e=> setForm({...form, projectType:e.target.value})} className="accent-[#123B2C]" required />
                    <span className="text-sm">{pt}</span>
                  </label>
                ))}
              </div>
              {errors.projectType && <p className="text-xs text-red-600 mt-1">{errors.projectType}</p>}
              <textarea placeholder="Notes (optional)" value={form.projectTypeNotes} onChange={e=> setForm({...form, projectTypeNotes:e.target.value})} className="mt-3 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" />
              {form.projectType==='Website Redesign' && <input placeholder="Existing website URL (optional)" value={form.existingWebsiteUrl} onChange={e=> setForm({...form, existingWebsiteUrl:e.target.value})} className="mt-2 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" />}
              {errors.existingWebsiteUrl && <p className="text-xs text-red-600">{errors.existingWebsiteUrl}</p>}
              {form.projectType==='Custom Web Application' && <textarea placeholder="Describe the custom application (required)" value={form.customAppDescription} onChange={e=> setForm({...form, customAppDescription:e.target.value})} className="mt-2 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" />}
              {errors.customAppDescription && <p className="text-xs text-red-600">{errors.customAppDescription}</p>}
            </div>
          )}
          {step===2 && (
            <div>
              <h2 className="font-medium">Tell us about your business.</h2>
              <div className="mt-3 grid gap-3">
                <label className="text-xs font-medium">Business name *<input value={form.businessName} onChange={e=> setForm({...form, businessName:e.target.value})} className="mt-1 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" /></label>
                {errors.businessName && <p className="text-xs text-red-600">{errors.businessName}</p>}
                <label className="text-xs font-medium">Industry *<input value={form.industry} onChange={e=> setForm({...form, industry:e.target.value})} className="mt-1 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" /></label>
                <label className="text-xs font-medium">Business description *<textarea value={form.businessDescription} onChange={e=> setForm({...form, businessDescription:e.target.value})} className="w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" /></label>
                <label className="text-xs font-medium">Target audience *<input value={form.targetAudience} onChange={e=> setForm({...form, targetAudience:e.target.value})} className="mt-1 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" /></label>
                <div>
                  <div className="text-xs font-medium">Objectives * (at least 1)</div>
                  <div className="mt-1 grid sm:grid-cols-2 gap-1.5">
                    {objectivesList.map(o=>(
                      <label key={o} className={`border rounded-xl px-3 py-2 text-xs flex items-center gap-2 cursor-pointer ${form.objectives.includes(o)?'border-[#123B2C] bg-[#F6F7F5]':'border-[#E7E9E7] bg-white'}`}>
                        <input type="checkbox" checked={form.objectives.includes(o)} onChange={e=> setForm({...form, objectives: e.target.checked? [...form.objectives,o] : form.objectives.filter((x:string)=>x!==o)})} /> {o}
                      </label>
                    ))}
                  </div>
                  {errors.objectives && <p className="text-xs text-red-600">{errors.objectives}</p>}
                </div>
                {form.objectives.includes('Other') && <input placeholder="Other objective (required)" value={form.objectivesNotes} onChange={e=> setForm({...form, objectivesNotes:e.target.value})} className="w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" />}
                {errors.objectivesNotes && <p className="text-xs text-red-600">{errors.objectivesNotes}</p>}
              </div>
            </div>
          )}
          {step===3 && (
            <div>
              <h2 className="font-medium">What should your website do?</h2>
              <p className="text-xs text-[#17191C]/60">Selections are requirements to assess, not promises.</p>
              <div className="mt-3 grid sm:grid-cols-2 gap-1.5">
                {featuresList.map(f=>(
                  <label key={f} className={`border rounded-xl px-3 py-2 text-xs flex items-center gap-2 cursor-pointer ${form.features.includes(f)?'border-[#123B2C] bg-[#F6F7F5]':'border-[#E7E9E7] bg-white'}`}>
                    <input type="checkbox" checked={form.features.includes(f)} onChange={e=> setForm({...form, features: e.target.checked? [...form.features,f] : form.features.filter((x:string)=>x!==f)})} /> {f}
                  </label>
                ))}
              </div>
              {errors.features && <p className="text-xs text-red-600">{errors.features}</p>}
              <textarea placeholder="Additional requirements (optional)" value={form.additionalRequirements} onChange={e=> setForm({...form, additionalRequirements:e.target.value})} className="mt-3 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" />
              {form.features.includes('Custom functionality') && <p className="text-xs text-amber-600">Please describe custom functionality above.</p>}
            </div>
          )}
          {step===4 && (
            <div>
              <h2 className="font-medium">Let&apos;s understand the project scope.</h2>
              <p className="text-xs text-[#17191C]/60">Budget is informational, not a price. Timeline is a preference, not a commitment.</p>
              <div className="mt-3 space-y-3">
                <label className="text-xs font-medium">Budget description (KES, optional) <span className="text-[#B9BEC5]">— or Not sure yet</span><textarea value={form.budgetDescription} onChange={e=> setForm({...form, budgetDescription:e.target.value})} className="w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" placeholder="e.g. 150,000 — 300,000" /></label>
                <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={form.budgetNotSure} onChange={e=> setForm({...form, budgetNotSure:e.target.checked, budgetDescription:e.target.checked?'Not sure yet':form.budgetDescription})} /> Not sure yet</label>
                <div>
                  <div className="text-xs font-medium">Timeline preference</div>
                  <div className="mt-1 grid gap-1.5">
                    {timelines.map(t=>(
                      <label key={t} className={`border rounded-xl px-3 py-2 text-xs flex items-center gap-2 cursor-pointer ${form.timelinePreference===t?'border-[#123B2C] bg-[#F6F7F5]':'border-[#E7E9E7] bg-white'}`}>
                        <input type="radio" checked={form.timelinePreference===t} onChange={()=> setForm({...form, timelinePreference:t})} /> {t}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium">Reference URLs (up to 5, optional)</div>
                  {form.referenceUrls.map((u:string,i:number)=>(
                    <div key={i} className="flex gap-2 mt-1">
                      <input value={u} onChange={e=>{ const a=[...form.referenceUrls]; a[i]=e.target.value; setForm({...form, referenceUrls:a})}} placeholder="https://example.com" className="flex-1 border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" />
                      <button onClick={()=> setForm({...form, referenceUrls: form.referenceUrls.filter((_:any,idx:number)=> idx!==i)})} className="text-xs border px-2 rounded-full">Remove</button>
                    </div>
                  ))}
                  {form.referenceUrls.length<5 && <button onClick={()=> setForm({...form, referenceUrls:[...form.referenceUrls,'']})} className="text-xs border px-3 py-1 rounded-full mt-1">Add URL</button>}
                  {errors.referenceUrls && <p className="text-xs text-red-600">{errors.referenceUrls}</p>}
                </div>
                <textarea placeholder="Reference notes (optional)" value={form.referenceNotes} onChange={e=> setForm({...form, referenceNotes:e.target.value})} className="w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" />
                <div>
                  <div className="text-xs font-medium">Attach files (optional, up to 3, 5MB each)</div>
                  <input type="file" multiple accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp" onChange={e=> setFiles(Array.from(e.target.files||[]).slice(0,3))} className="mt-1 text-sm" />
                  <div className="text-xs text-[#B9BEC5]">Allowed: PDF, DOC, TXT, PNG, JPG, WEBP. Max 3 files, 5MB each, 10MB total.</div>
                  {files.map(f=> <div key={f.name} className="text-xs flex items-center gap-2 mt-1">{f.name} — {(f.size/1024/1024).toFixed(2)}MB <button onClick={()=> setFiles(files.filter(x=>x!==f))} className="text-red-600"><X size={12}/></button></div>)}
                </div>
              </div>
            </div>
          )}
          {step===5 && (
            <div>
              <h2 className="font-medium">Where can we reach you?</h2>
              <div className="mt-3 grid gap-3">
                <label className="text-xs font-medium">Full name *<input value={form.fullName} onChange={e=> setForm({...form, fullName:e.target.value})} className="mt-1 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" /></label>
                {errors.fullName && <p className="text-xs text-red-600">{errors.fullName}</p>}
                <label className="text-xs font-medium">Email *<input type="email" value={form.email} onChange={e=> setForm({...form, email:e.target.value})} className="mt-1 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" /></label>
                {errors.email && <p className="text-xs text-red-600">{errors.email}</p>}
                <label className="text-xs font-medium">Phone *<input value={form.phone} onChange={e=> setForm({...form, phone:e.target.value})} placeholder="0712345678" className="mt-1 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" /></label>
                {errors.phone && <p className="text-xs text-red-600">{errors.phone}</p>}
                <label className="text-xs font-medium">Preferred contact method
                  <select value={form.preferredContactMethod} onChange={e=> setForm({...form, preferredContactMethod:e.target.value})} className="mt-1 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm bg-white">
                    <option value="">Select</option><option>Phone call</option><option>WhatsApp</option><option>Email</option>
                  </select>
                </label>
                <label className="text-xs font-medium">Additional comments<textarea value={form.additionalComments} onChange={e=> setForm({...form, additionalComments:e.target.value})} className="mt-1 w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm" /></label>
                <div className="border border-[#E7E9E7] rounded-xl p-3 bg-[#F6F7F5]">
                  <h3 className="font-medium text-sm">Review</h3>
                  <div className="text-xs space-y-1 mt-2">
                    <div>Project: {form.projectType} {form.projectType==='Custom Web Application' && `— ${form.customAppDescription}`}</div>
                    <div>Business: {form.businessName} • {form.industry}</div>
                    <div>Objectives: {form.objectives.join(', ')}</div>
                    <div>Features: {form.features.join(', ')}</div>
                    <div>Budget: {form.budgetDescription || 'Not specified'}</div>
                    <div>Timeline: {form.timelinePreference}</div>
                  </div>
                  <div className="mt-2 flex gap-2">
                    {[1,2,3,4,5].map(n=> <button key={n} onClick={()=>setStep(n)} className="text-xs border bg-white px-2 py-1 rounded-full">Edit {n}</button>)}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={form.consent} onChange={e=> setForm({...form, consent:e.target.checked})} /> I agree to the privacy policy <a href="/privacy" className="text-[#123B2C] underline">View</a></label>
                {errors.consent && <p className="text-xs text-red-600">{errors.consent}</p>}
                <input type="text" value={honeypot} onChange={e=> setHoneypot(e.target.value)} style={{display:'none'}} tabIndex={-1} autoComplete="off" />
              </div>
            </div>
          )}
          <div className="mt-6 flex justify-between">
            {step>1 ? <button onClick={back} className="px-4 py-2 rounded-full border border-[#E7E9E7] text-sm">Back</button> : <span/>}
            {step<5 ? <button onClick={next} className="px-5 py-2 rounded-full bg-[#123B2C] text-white text-sm font-medium">Continue <ArrowRight size={14} className="inline ml-1"/></button> : <button onClick={submit} disabled={submitting} className="px-5 py-2 rounded-full bg-[#123B2C] text-white text-sm font-medium disabled:opacity-50">{submitting?'Submitting...':'Submit enquiry'}</button>}
          </div>
        </div>
      </div>
    </div>
  )
}
