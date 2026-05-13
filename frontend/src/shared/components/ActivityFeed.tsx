import { Info } from 'lucide-react'
import type { Activity } from '../../entities/soms/types'

export function ActivityFeed({ activities }: { activities: Activity[] }) {
  return (
    <div className="mt-4 grid gap-4">
      {activities.map((activity) => (
        <article className="flex items-start gap-3" key={activity.id}>
          <span className="grid size-7 place-items-center rounded-full border-2 border-slate-200 text-soms-blue">
            <Info className="size-4" strokeWidth={2} />
          </span>
          <div>
            <strong className="text-sm font-semibold">{activity.message}</strong>
            <p className="mt-0.5 text-xs text-slate-600">{activity.timeAgo}</p>
          </div>
        </article>
      ))}
    </div>
  )
}
