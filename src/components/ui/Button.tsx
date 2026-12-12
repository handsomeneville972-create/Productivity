import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'whatsapp';
type Size = 'sm' | 'md' | 'lg';

const variantClasses: Record<Variant, string> = {
  primary: 'bg-[#f8920e] text-[#12161f] hover:bg-[#e07f05] border border-[#f8920e]',
  secondary: 'bg-white text-[#12161f] border border-[#e4ded2] hover:border-[#a9a296] hover:bg-[#f4f0e8]',
  ghost: 'bg-transparent text-[#5a6068] hover:bg-[#f0ebe1] border border-transparent',
  whatsapp: 'bg-[#25D366] text-white hover:bg-[#1da851] border border-[#25D366]',
};

const sizeClasses: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: PropsWithChildren<{ variant?: Variant; size?: Size; className?: string } & ButtonHTMLAttributes<HTMLButtonElement>>) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full font-bold transition disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
