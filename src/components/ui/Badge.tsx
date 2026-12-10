import type { PropsWithChildren, HTMLAttributes } from 'react';
type Variant = 'charcoal' | 'forest' | 'silver' | 'success' | 'warning' | 'danger';
const map: Record<Variant, string> = {
  charcoal: 'bg-[#0a1510] text-white border-[#0a1510]',
  forest: 'bg-[#1a4d2e] text-white border-[#1a4d2e]',
  silver: 'bg-zinc-50 text-zinc-700 border-zinc-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
};
export function Badge({ variant = 'silver', className = '', children, ...props }: PropsWithChildren<{ variant?: Variant; className?: string } & HTMLAttributes<HTMLSpanElement>>) {
  return <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${map[variant]} ${className}`} {...props}>{children}</span>;
}
