import { Truck, ShieldCheck, CreditCard, MessageCircle, MapPin, PackageCheck } from 'lucide-react'
import type { StoreSettings } from '../../lib/storeSettings'

export default function BenefitsStrip({ store }: { store: StoreSettings }) {
  const items = [
    { icon: Truck, title: 'Countrywide delivery', text: 'Fee by city, shown at checkout' },
    { icon: MapPin, title: 'Westlands collection', text: `Free pickup — ${store.addressShort}` },
    { icon: ShieldCheck, title: 'Warranty as listed', text: 'Months stated on each product' },
    { icon: CreditCard, title: 'Secure payment', text: 'Paystack in KES, bank or LPO' },
    { icon: MessageCircle, title: 'Customer support', text: 'WhatsApp and email help' },
    { icon: PackageCheck, title: 'Guest checkout', text: 'No account needed to order' },
  ]

  return (
    <section aria-label="Shopping benefits" className="border-b border-[#E4DED2] bg-white">
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-x-4 gap-y-3.5 px-4 py-4 sm:grid-cols-3 lg:grid-cols-6 lg:gap-0 lg:px-6 lg:py-5">
        {items.map((item, i) => (
          <div
            key={item.title}
            className={`flex items-center gap-2.5 lg:px-4 ${i > 0 ? 'lg:border-l lg:border-[#eee9de]' : ''} ${i === 0 ? 'lg:pl-0' : ''} ${i === items.length - 1 ? 'lg:pr-0' : ''}`}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fdf0dc] text-[#c76a03]">
              <item.icon size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-[12px] font-bold leading-tight text-[#12161f] sm:text-[13px]">{item.title}</div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#7a7468]">{item.text}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
