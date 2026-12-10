import type { PropsWithChildren, HTMLAttributes } from 'react';
export function Card({ className = '', children, ...props }: PropsWithChildren<{ className?: string } & HTMLAttributes<HTMLDivElement>>) {
  return <div className={`bg-white rounded-2xl border border-zinc-200 ${className}`} {...props}>{children}</div>;
}
export function CardHeader({ className = '', children, ...props }: PropsWithChildren<{ className?: string } & HTMLAttributes<HTMLDivElement>>) {
  return <div className={`p-4 border-b border-zinc-100 ${className}`} {...props}>{children}</div>;
}
export function CardBody({ className = '', children, ...props }: PropsWithChildren<{ className?: string } & HTMLAttributes<HTMLDivElement>>) {
  return <div className={`p-4 ${className}`} {...props}>{children}</div>;
}
