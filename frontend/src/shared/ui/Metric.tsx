export function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-soms-soft p-3">
      <span className="block text-xs text-slate-600">{label}</span>
      <strong className="mt-1 block text-xl font-black text-soms-blue-dark">{value}</strong>
    </div>
  )
}
