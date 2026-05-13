import { cn } from '../lib/cn'

export function Card({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn('rounded-xl border border-soms-border bg-white shadow-sm shadow-slate-950/10', className)}
      {...props}
    />
  )
}
