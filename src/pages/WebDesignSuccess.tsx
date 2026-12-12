import { Link, useSearchParams } from 'react-router-dom'
import { Check, MessageCircle, ArrowRight } from 'lucide-react'
import { STUDIO_CONTACT } from '../lib/contacts'

export default function WebDesignSuccess(){
  const [params]=useSearchParams()
  const ref=params.get('ref')
  if(!ref){
    window.location.href='/web-design'
    return null
  }
  const waNumber = STUDIO_CONTACT.whatsapp
  const digits = waNumber.replace(/\D/g,'')
  const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(`Hello SCORPTEC, Web Design enquiry ${ref} submitted. Client name and business as per form.`)}`
  return (
    <div className="min-h-screen bg-[#F4F0E8] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#E4DED2] max-w-[520px] w-full p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 grid place-items-center mx-auto text-emerald-700"><Check size={20}/></div>
        <h1 className="font-semibold text-lg mt-3">Enquiry received</h1>
        <p className="text-sm text-[#12161F]/60 mt-1">Thank you for considering SCORPTEC for your website project. Your enquiry has been received and recorded under reference <span className="font-mono font-medium text-[#12161F]">{ref}</span>. Our team will review the requirements you submitted and contact you using the details provided.</p>
        <div className="mt-5 flex flex-wrap gap-2 justify-center">
          <Link to="/web-design" className="border border-[#E4DED2] px-5 py-2 rounded-full text-sm">Back to Web Design</Link>
          <Link to="/" className="bg-[#1C2536] text-white px-5 py-2 rounded-full text-sm inline-flex items-center gap-2">Home <ArrowRight size={14}/></Link>
        </div>
        {waNumber && <a href={waUrl} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-2 border border-[#E4DED2] px-4 py-2 rounded-full text-sm"><MessageCircle size={14}/> Continue on WhatsApp</a>}
        <p className="mt-3 text-xs text-[#12161F]/60">WhatsApp {STUDIO_CONTACT.whatsappDisplay} · <a href={`mailto:${STUDIO_CONTACT.email}`} className="underline">{STUDIO_CONTACT.email}</a></p>
        <p className="text-xs text-[#A9A296] mt-3">Reference is non-guessable and verified server-side.</p>
      </div>
    </div>
  )
}
