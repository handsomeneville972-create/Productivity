import type { PropsWithChildren, HTMLAttributes } from 'react';
type Variant = 'charcoal' | 'forest' | 'amber' | 'silver' | 'success' | 'warning' | 'danger';
const map: Record<Variant, string> = {
  charcoal: 'bg-[#12161f] text-white border-[#12161f]',
  forest: 'bg-[#1c2536] text-white border-[#1c2536]',
  amber: 'bg-[#fdf0dc] text-[#a2460a] border-[#f2d3a6]',
  silver: 'bg-[#f4f0e8] text-[#5a6068] border-[#e4ded2]',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
};
export function Badge({ variant = 'silver', className = '', children, ...props }: PropsWithChildren<{ variant?: Variant; className?: string } & HTMLAttributes<HTMLSpanElement>>) {
  return <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${map[variant]} ${className}`} {...props}>{children}</span>;
}
