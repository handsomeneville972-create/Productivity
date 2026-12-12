import { Link } from 'react-router-dom'
import { ArrowRight, Check, Globe, Layers, ShoppingCart, Building2, RefreshCw, Smartphone, Shield, Search, Code2, Palette, Zap, Users, FileText, BarChart3, MessageCircle } from 'lucide-react'
import { STUDIO_CONTACT } from '../lib/contacts'

export default function WebDesign(){
  return (
    <div className="min-h-screen bg-[#F4F0E8]">
      {/* Compact navigation is already in App header, this page is standalone but we include a minimal top */}
      <div className="bg-[#12161F] text-white">
        <div className="max-w-[1100px] mx-auto px-4 lg:px-6 py-4 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 font-black tracking-[0.16em] text-xs">SCORPTEC</Link>
          <span className="text-white/20">/</span>
          <span className="text-sm font-medium">Web Design</span>
          <Link to="/web-design/request" className="ml-auto bg-white text-[#12161F] px-4 py-2 rounded-full text-sm font-semibold">Start a Project</Link>
        </div>
      </div>

      {/* A: Cinematic hero */}
      <section className="relative overflow-hidden bg-[#12161F] text-white">
        <div className="absolute inset-0 bg-gradient-to-br from-[#1C2536]/30 via-transparent to-[#0B1220]/40" />
        <div className="absolute -top-32 -right-32 w-[600px] h-[600px] bg-[#1C2536]/20 rounded-full blur-[80px]" />
        <div className="relative max-w-[1100px] mx-auto px-4 lg:px-6 py-10 lg:py-16 grid lg:grid-cols-2 gap-8 items-center">
          <div>
            <div className="flex items-center gap-3"><span className="h-px w-8 bg-[#F8920E]" /><span className="label-mono text-white/72">Web Design Services</span></div>
            <h1 className="font-serif text-[32px] lg:text-[44px] leading-[1.06] tracking-[-0.01em] mt-5">Digital experiences.<br/><span className="italic text-white/85">Designed to move businesses forward.</span></h1>
            <p className="text-sm leading-relaxed mt-4 max-w-xl text-white/88">We design and develop modern, performance-conscious websites that help businesses present themselves professionally, connect with customers and grow online. Each project is scoped to your requirements and built with maintainability in mind.</p>
            <p className="text-xs leading-relaxed mt-2 max-w-xl text-white/72">From business websites and e-commerce to landing pages and corporate sites — scope, integrations and timelines are confirmed during assessment. No guarantees about rankings, traffic or sales.</p>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link to="/web-design/request" className="bg-[#F8920E] hover:bg-[#E07F05] transition text-[#12161F] px-6 py-3 rounded-full text-sm font-semibold inline-flex items-center gap-2">Start a Project <ArrowRight size={16}/></Link>
              <a href="#selected-work" className="border border-white/15 text-white px-6 py-3 rounded-full text-sm font-medium hover:bg-white/10">Explore Our Work</a>
            </div>
          </div>
          <div className="relative lg:h-[360px] flex items-center justify-center">
            <div className="relative w-[340px] lg:w-[420px] bg-[#12161F] rounded-xl border border-white/10 shadow-2xl overflow-hidden">
              <div className="h-7 bg-[#1A2130] border-b border-white/10 flex items-center gap-1.5 px-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[#333B4A]"/><span className="w-2.5 h-2.5 rounded-full bg-[#333B4A]"/><span className="w-2.5 h-2.5 rounded-full bg-[#333B4A]"/>
                <span className="ml-3 text-[10px] text-white/65 font-mono">scorptec.shop</span>
              </div>
              <div className="p-4 space-y-3">
                <div className="h-20 bg-[#F4F0E8] rounded-xl border border-[#E4DED2]/20 flex items-center justify-center"><span className="text-xs text-[#12161F]/65">Hero • Design Concept</span></div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="h-14 bg-white/10 rounded-lg"/><div className="h-14 bg-white/10 rounded-lg"/><div className="h-14 bg-white/10 rounded-lg"/>
                </div>
                <div className="h-8 bg-[#1C2536] rounded-full w-32"/>
              </div>
            </div>
            <div className="absolute -bottom-3 right-4 lg:right-8 w-[120px] bg-[#12161F] rounded-[16px] border border-white/10 shadow-xl overflow-hidden hidden sm:block">
              <div className="h-4 bg-[#1A2130] flex items-center justify-center"><span className="w-8 h-1 bg-white/20 rounded-full"/></div>
              <div className="p-2 space-y-1.5">
                <div className="h-10 bg-[#F4F0E8] rounded-lg"/>
                <div className="h-2 w-full bg-white/10 rounded"/><div className="h-2 w-2/3 bg-white/10 rounded"/>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* B: What we build */}
      <section className="max-w-[1100px] mx-auto px-4 lg:px-6 py-8 lg:py-10">
        <h2 className="text-lg font-semibold text-[#12161F]">What we build</h2>
        <p className="text-sm text-[#12161F]/80 mt-1">Five focused website categories — each scoped to your requirements. No portfolio/CV design in this service.</p>
        <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            {title:"Business Websites", desc:"Professional presence for small and growing businesses.", icon: Building2},
            {title:"E-commerce Websites", desc:"Product catalogues, cart, checkout and payment integrations where required.", icon: ShoppingCart},
            {title:"Landing Pages", desc:"Focused pages for campaigns, launches and conversions.", icon: Layers},
            {title:"Corporate and Institutional Websites", desc:"Structured, credible sites for organisations and institutions.", icon: Globe},
            {title:"Website Redesigns", desc:"Improved design, usability, structure and performance for existing sites.", icon: RefreshCw},
          ].map(c=>(
            <div key={c.title} className="bg-white rounded-2xl border border-[#E4DED2] p-4">
              <div className="w-9 h-9 rounded-xl bg-[#F4F0E8] border border-[#E4DED2] grid place-items-center"><c.icon size={16} className="text-[#1C2536]"/></div>
              <div className="font-medium text-sm mt-2">{c.title}</div><div className="text-xs text-[#12161F]/80 mt-1">{c.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* C: What every website should deliver */}
      <section className="max-w-[1100px] mx-auto px-4 lg:px-6 py-6">
        <div className="bg-white rounded-2xl border border-[#E4DED2] p-5 lg:p-6">
          <h2 className="font-semibold text-[#12161F]">What every website should deliver</h2>
          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
            {[
              "Responsive design — works on phones, tablets and desktops",
              "User-friendly navigation and clear content hierarchy",
              "Performance-conscious development",
              "SEO foundations — titles, metadata, URLs, headings, alt text",
              "Appropriate security practices",
              "Accessibility-conscious design",
              "Maintainable architecture",
              "Content management where required",
              "Structured data where accurate",
            ].map(t=> <div key={t} className="flex gap-2"><Check size={14} className="text-[#1C2536] mt-0.5 shrink-0"/><span className="text-[#12161F]/88">{t}</span></div>)}
          </div>
          <p className="text-xs text-[#6F685C] mt-3">Final scope depends on agreed requirements.</p>
        </div>
      </section>

      {/* D: Additional capabilities */}
      <section className="max-w-[1100px] mx-auto px-4 lg:px-6 py-6">
        <h2 className="font-semibold text-[#12161F]">Additional capabilities</h2>
        <p className="text-xs text-[#12161F]/80">Scoped and confirmed during assessment — no feasibility promises.</p>
        <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
          {["Payment gateway integrations","Booking / appointments","Contact / enquiry forms","Product catalogues","CMS","Dashboards / admin interfaces","User accounts / auth","API integrations","Analytics","Multilingual","Custom workflows","Search functionality"].map(c=> <div key={c} className="bg-white rounded-xl border border-[#E4DED2] px-3 py-2.5 flex items-center gap-2"><Code2 size={12} className="text-[#6F685C]"/>{c}</div>)}
        </div>
      </section>

      {/* E: SEO */}
      <section className="max-w-[1100px] mx-auto px-4 lg:px-6 py-6">
        <div className="bg-[#12161F] text-white rounded-2xl p-5 lg:p-6">
          <h2 className="font-semibold">SEO and Google visibility</h2>
          <div className="mt-3 grid sm:grid-cols-2 gap-3 text-xs leading-relaxed text-white/88">
            <div className="space-y-2">
              <div className="flex gap-2"><Search size={12} className="text-[#7bc89a] mt-0.5"/>Technical SEO foundations and search-friendly architecture</div>
              <div className="flex gap-2"><FileText size={12} className="text-[#7bc89a] mt-0.5"/>Titles, metadata, descriptive URLs, heading structure</div>
              <div className="flex gap-2"><Palette size={12} className="text-[#7bc89a] mt-0.5"/>Image optimisation and alt text, performance, structured data</div>
            </div>
            <div className="space-y-2">
              <div className="flex gap-2"><BarChart3 size={12} className="text-[#7bc89a] mt-0.5"/>Search Console setup where included, local SEO where relevant</div>
              <div className="flex gap-2"><MessageCircle size={12} className="text-[#7bc89a] mt-0.5"/>Content guidance where included</div>
            </div>
          </div>
          <p className="text-xs font-medium mt-4 p-3 bg-white/10 rounded-xl border border-white/10">No rankings, first-page placement, traffic or lead results are promised. SEO work builds foundations; results depend on many factors.</p>
        </div>
      </section>

      {/* F: Process */}
      <section className="max-w-[1100px] mx-auto px-4 lg:px-6 py-6">
        <h2 className="font-semibold text-[#12161F]">Development process</h2>
        <p className="text-xs text-[#12161F]/80">Timelines depend on scope. No durations are promised.</p>
        <div className="mt-4 grid sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {["Discovery","Planning and Design","Development","Testing and Optimisation","Launch and Handover","Continued Support"].map((s,i)=>(
            <div key={s} className="bg-white rounded-2xl border border-[#E4DED2] p-3 text-center">
              <div className="w-8 h-8 rounded-full bg-[#1C2536] text-white grid place-items-center mx-auto text-xs font-bold">{i+1}</div>
              <div className="font-medium text-xs mt-2">{s}</div>
              <div className="text-[11px] text-[#6F685C] mt-1">{i===5?"Where agreed":""}</div>
            </div>
          ))}
        </div>
      </section>

      {/* G: Selected work */}
      <section id="selected-work" className="max-w-[1100px] mx-auto px-4 lg:px-6 py-6">
        <h2 className="font-semibold text-[#12161F]">Selected work</h2>
        <p className="text-xs text-[#12161F]/80">Verified projects from our work. Concepts are labelled as “Design Concept”.</p>
        <div className="mt-4 grid sm:grid-cols-2 gap-3">
          {[
            {title:"TechMart Kenya — E-commerce", img:"https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400&q=80", label:"Design Concept"},
            {title:"Nairobi Law — Corporate", img:"https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&q=80", label:"Design Concept"},
          ].map(c=>(
            <div key={c.title} className="bg-white rounded-2xl border border-[#E4DED2] overflow-hidden">
              <img src={c.img} alt="" loading="lazy" decoding="async" className="w-full h-40 object-cover" />
              <div className="p-3"><div className="font-medium text-sm">{c.title}</div><span className="text-xs bg-[#F4F0E8] border border-[#E4DED2] px-2 py-1 rounded-full">{c.label}</span></div>
            </div>
          ))}
        </div>
        <div className="mt-4 text-xs"><Link to="/web-design/request" className="text-[#1C2536] underline">Start your project</Link></div>
      </section>

      {/* H: Closing CTA */}
      <section className="max-w-[1100px] mx-auto px-4 lg:px-6 py-8">
        <div className="bg-[#12161F] text-white rounded-2xl p-6 lg:p-8 text-center">
          <h2 className="text-xl lg:text-2xl font-semibold">Let&apos;s build something meaningful.</h2>
          <p className="text-sm text-white/82 mt-2 max-w-xl mx-auto">Tell us about your business and the website you have in mind. We&apos;ll review your requirements and get back to you.</p>
          <Link to="/web-design/request" className="inline-flex items-center gap-2 bg-white text-[#12161F] px-6 py-3 rounded-full text-sm font-semibold mt-4">Start Your Project <ArrowRight size={16}/></Link>
          <div className="mt-4 text-xs text-white/72">
            WhatsApp {STUDIO_CONTACT.whatsappDisplay} · <a href={`mailto:${STUDIO_CONTACT.email}`} className="underline hover:text-white">{STUDIO_CONTACT.email}</a>
          </div>
        </div>
      </section>

      {/* I: FAQs */}
      <section className="max-w-[1100px] mx-auto px-4 lg:px-6 pb-8">
        <h2 className="font-semibold text-[#12161F]">Frequently asked questions</h2>
        <div className="mt-4 space-y-2">
          {[
            ["What types of websites does SCORPTEC develop?","Business websites, e-commerce websites, landing pages, corporate and institutional websites, and website redesigns, plus custom web applications assessed case by case."],
            ["Can SCORPTEC redesign an existing website?","Yes; improved design, usability, structure and performance, assessed against the current site."],
            ["Can my website accept online payments?","Payment integrations can be scoped into a project; feasibility and the provider are confirmed during assessment."],
            ["Can I manage my website content after launch?","Content management can be included where required and agreed."],
            ["Will my website work on mobile devices?","Responsive design is a core aim of every project."],
            ["Do you provide SEO services?","SEO foundations can be built into development; no specific rankings or traffic are promised."],
            ["How long does website development take?","Duration is established after requirements and scope are reviewed."],
            ["How much does a website cost?","Quotations are personalised and depend on requirements, complexity, integrations and project scope."],
            ["Do you provide website maintenance?","Maintenance or support can be arranged where agreed as part of the project; terms are confirmed in the proposal."],
            ["Can I request functionality specific to my business?","Yes; describe it in the enquiry and it will be assessed."],
          ].map(([q,a])=>(
            <details key={q} className="bg-white rounded-2xl border border-[#E4DED2] p-4 group">
              <summary className="font-medium text-sm cursor-pointer list-none flex items-center justify-between">{q}<span className="text-[#6F685C] group-open:rotate-180 transition">⌄</span></summary>
              <p className="text-sm text-[#12161F]/80 mt-2">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
