import { Card } from '../../../shared/ui/Card'

export function StatCard({ label, value, tone, icon }: { label: string; value: number; tone: string; icon: string }) {
  return (
    <Card className="grid min-h-36 content-center gap-2 p-6">
      <span className={`grid size-12 place-items-center rounded-xl text-xl ${tone}`}>{icon}</span>
      <span className="text-xs font-black uppercase tracking-wide text-slate-700">{label}</span>
      <strong className="text-4xl font-black leading-none text-slate-950">{value}</strong>
    </Card>
  )
}
