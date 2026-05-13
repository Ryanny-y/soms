import { cn } from '../lib/cn'

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-black uppercase text-sky-800',
        className,
      )}
      {...props}
    />
  )
}
