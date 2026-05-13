import { CalendarX } from 'lucide-react'

export function EmptyState({ message, hint }: { message: string; hint?: string }) {
  return (
    <div className="grid min-h-36 place-items-center content-center gap-2 rounded-xl bg-white text-center text-slate-950">
      <CalendarX className="size-5 text-slate-500" strokeWidth={2} />
      <strong className="font-semibold">{message}</strong>
      {hint ? <p className="text-sm text-soms-muted">{hint}</p> : null}
    </div>
  )
}
