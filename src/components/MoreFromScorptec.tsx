import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { STUDIO_CONTACT, waLink } from '../lib/contacts'

const PORTFOLIO_LAYOUTS = [
  { name: 'Creative Director', role: 'Photography · Nairobi', img: '/img/more/photographer.jpg', slot: 'lg:col-start-3 lg:row-start-1' },
  { name: 'Architect Studio', role: 'Architecture · Mombasa', img: '/img/more/architect.jpg', slot: 'lg:col-start-4 lg:row-start-1' },
  { name: 'Engineer CV', role: 'CV & case studies', img: '/img/more/engineer.jpg', slot: 'lg:col-start-3 lg:row-start-2' },
  { name: 'Artist Folio', role: 'Gallery & shop', img: '/img/more/artist.jpg', slot: 'lg:col-start-4 lg:row-start-2' },
  { name: 'Consultant', role: 'Services & writing', img: '/img/more/consultant.jpg', slot: 'lg:col-start-3 lg:row-start-3' },
  { name: 'Developer', role: 'Code & demos', img: '/img/more/developer.jpg', slot: 'lg:col-start-4 lg:row-start-3' },
]

const STUDIO_FACTS = [
  ['Written scope', 'A fixed scope and quotation before the build starts.'],
  ['Built to last', 'Clean code, fast pages and search foundations.'],
  ['Support after launch', 'Handover notes and support where agreed.'],
]

export default function MoreFromScorptec({ onPortfolioRequest }: { onPortfolioRequest: () => void }) {
  return (
    <section id="more" className="relative scroll-mt-20 border-t border-white/10 bg-[#12161F] text-white">
      <div className="mx-auto max-w-[1440px] px-4 py-16 lg:px-6 lg:py-24">
        {/* Section head */}
        <div className="flex flex-col gap-6 border-b border-white/10 pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#F8920E]" />
              <span className="label-mono text-white/60">Web design &amp; portfolios</span>
            </div>
            <h2 className="mt-5 font-serif text-[38px] leading-[1.02] tracking-[-0.02em] sm:text-[54px] lg:text-[66px]">
              More from <span className="italic text-[#F8920E]">Scorptec</span>
            </h2>
          </div>
          <p className="max-w-md text-[15px] leading-relaxed text-white/65 lg:text-right">
            A website for your business, or a portfolio site for your work — planned, designed and built around what you do. Scope, content and integrations are written down before work starts.
          </p>
        </div>

        {/* Mosaic */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:mt-10 lg:grid-cols-4">
          {/* Websites feature tile */}
          <article className="group relative col-span-2 min-h-[400px] overflow-hidden rounded-[22px] border border-white/10 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:min-h-0">
            <img
              src="/img/more/website.jpg"
              alt="A designer's desk with a code editor beside a live website preview"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0B1220] via-[#0B1220]/70 to-[#0B1220]/10" />
            <div className="relative z-10 flex h-full flex-col justify-end p-6 sm:p-8">
              <span className="label-mono text-[#F8920E]">Websites</span>
              <h3 className="mt-3 max-w-lg font-serif text-[26px] leading-[1.08] sm:text-[34px]">Sites that present your business clearly.</h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/72">
                Business sites, online stores and redesigns. Built fast, easy to update after launch, and scoped before any work begins.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="/web-design/request" className="inline-flex items-center gap-2 rounded-full bg-[#F8920E] px-5 py-2.5 text-sm font-semibold text-[#12161F] transition hover:bg-[#E07F05]">
                  Request a quotation <ArrowRight size={15} />
                </a>
                <a href="/web-design" className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0B1220]/40 px-5 py-2.5 text-sm font-medium text-white transition hover:border-white/50 hover:bg-white/10">
                  About this service
                </a>
              </div>
            </div>
          </article>

          {/* Portfolios offer tile */}
          <article className="col-span-2 flex flex-col justify-between gap-6 rounded-[22px] bg-[#F8920E] p-6 text-[#12161F] sm:p-8 lg:col-start-1 lg:row-start-3">
            <div>
              <span className="label-mono text-[#12161F]/70">Portfolios</span>
              <h3 className="mt-3 font-serif text-[26px] leading-[1.08] sm:text-[30px]">Work that is worth a second look.</h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#12161F]/80">
                A quiet, well-built site for your work. Six layouts below show the range — each one is written for your field, then built to load fast.
              </p>
            </div>
            <div>
              <ul className="grid gap-x-4 gap-y-2 text-xs font-medium text-[#12161F]/85 sm:grid-cols-3">
                {['Your own domain', 'Search setup', 'One year of support'].map(t => (
                  <li key={t} className="flex items-center gap-2"><Check size={13} className="shrink-0" />{t}</li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
                <button type="button" onClick={onPortfolioRequest} className="inline-flex items-center gap-2 rounded-full bg-[#12161F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B1220]">
                  Request a portfolio <ArrowRight size={15} />
                </button>
                <a href="#ourwork" className="inline-flex items-center gap-2 text-sm font-semibold text-[#12161F]/85 underline underline-offset-4 transition hover:text-[#12161F]">
                  See our work
                </a>
              </div>
            </div>
          </article>

          {/* Portfolio layout tiles */}
          {PORTFOLIO_LAYOUTS.map(card => (
            <figure
              key={card.name}
              className={`group relative h-[190px] overflow-hidden rounded-[20px] border border-white/10 bg-white/[0.04] sm:h-[240px] lg:h-auto lg:min-h-[236px] ${card.slot}`}
            >
              <img
                src={card.img}
                alt={card.name}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1000ms] ease-out group-hover:scale-[1.07]"
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0B1220]/90 via-[#0B1220]/30 to-transparent" />
              <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-[#12161F] opacity-0 transition duration-300 group-hover:opacity-100" aria-hidden>
                <ArrowUpRight size={14} />
              </span>
              <figcaption className="absolute inset-x-0 bottom-0 p-4">
                <div className="font-serif text-[17px] leading-tight text-white">{card.name}</div>
                <div className="mt-1 text-[11px] text-white/72">{card.role}</div>
                <span className="mt-2 block h-px w-0 bg-[#F8920E] transition-all duration-500 ease-out group-hover:w-10" />
              </figcaption>
            </figure>
          ))}
        </div>

        {/* Quiet facts strip */}
        <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-3">
          {STUDIO_FACTS.map(([t, d]) => (
            <div key={t} className="bg-[#12161F] px-5 py-4">
              <div className="text-sm font-medium text-white">{t}</div>
              <div className="mt-1 text-xs leading-relaxed text-white/50">{d}</div>
            </div>
          ))}
        </div>

        {/* Contact and note */}
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/50">
          <span>
            Questions? WhatsApp{' '}
            <a href={waLink(STUDIO_CONTACT, 'Hello SCORPTEC, I would like to ask about a website or portfolio project.')} target="_blank" rel="noopener noreferrer" className="text-white/85 underline hover:text-white">{STUDIO_CONTACT.whatsappDisplay}</a>
          </span>
          <span className="hidden text-white/20 sm:inline">·</span>
          <a href={`mailto:${STUDIO_CONTACT.email}`} className="text-white/85 underline hover:text-white">{STUDIO_CONTACT.email}</a>
          <span className="ml-auto hidden md:inline">Layouts show design directions. Your site is drawn around your own work.</span>
        </div>
      </div>
    </section>
  )
}
