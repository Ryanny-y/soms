export function EmptyState({ message, hint }: { message: string; hint?: string }) {
  return (
    <div className="grid min-h-36 place-items-center content-center gap-2 rounded-xl bg-white text-center text-slate-950">
      <span className="text-xl text-slate-500">▣</span>
      <strong className="font-semibold">{message}</strong>
      {hint ? <p className="text-sm text-soms-muted">{hint}</p> : null}
    </div>
  )
}
