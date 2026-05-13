import { backendAssetUrl } from '../../lib/apiClient'
import type { EventItem } from '../soms/types'

export function EventMini({ event }: { event: EventItem }) {
  return (
    <article className="flex min-h-20 items-center gap-3 rounded-xl border-l-4 border-soms-blue bg-soms-soft p-3">
      <img className="size-12 rounded-full object-cover" alt="" src={backendAssetUrl(event.organizationLogoUrl)} />
      <div>
        <strong className="text-sm font-bold text-soms-blue-dark">{event.organizationAbbreviation}</strong>
        <h3 className="font-semibold text-slate-950">{event.title}</h3>
        <p className="text-sm text-slate-700">
          {new Date(`${event.eventDate}T00:00:00`).toLocaleString('en-US', { month: 'short', day: 'numeric' })} -{' '}
          {event.startTime.replace(' AM', '').replace(' PM', '')}
        </p>
      </div>
    </article>
  )
}
