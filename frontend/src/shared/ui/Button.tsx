import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../lib/cn'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'success' | 'soft' | 'ghost'
}

const variants = {
  primary: 'bg-soms-blue-dark text-white shadow-md shadow-blue-950/15 hover:bg-soms-blue',
  success: 'bg-emerald-600 text-white shadow-md shadow-emerald-950/15 hover:bg-emerald-500',
  soft: 'bg-soms-soft text-slate-950 hover:bg-blue-50',
  ghost: 'bg-transparent text-soms-blue hover:bg-soms-soft',
}

export function Button({ className, variant = 'primary', ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}
