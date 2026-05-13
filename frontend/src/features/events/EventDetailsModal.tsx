import { X } from 'lucide-react'
import type { EventItem } from '../../entities/soms/types'
import { shortDate } from '../../lib/format'
import { Badge } from '../../shared/ui/Badge'
import { Metric } from '../../shared/ui/Metric'

export function EventDetailsModal({ event, onClose }: { event: EventItem; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-6">
      <article className="relative max-h-[92vh] w-[min(768px,94vw)] overflow-auto rounded-xl bg-white">
        <button className="absolute right-5 top-4 z-10 grid size-9 place-items-center rounded-full bg-black/25 text-white" onClick={onClose} type="button">
          <X className="size-5" strokeWidth={2.2} />
        </button>
        <div className="relative">
          <img className="h-80 w-full object-cover" alt="" src={event.bannerUrl} />
          <Badge className="absolute left-4 top-4 bg-white">{titleCase(event.status)}</Badge>
        </div>
        <div className="p-8">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
            <img className="size-14 rounded-full object-cover" alt="" src={event.organizationLogoUrl} />
            <div>
              <span className="block text-xs font-bold uppercase tracking-wide text-slate-500">Organized By</span>
              <strong className="text-lg font-bold text-soms-blue-dark">{event.organizationName}</strong>
            </div>
          </div>
          <h2 className="mt-5 text-3xl font-bold text-soms-blue-dark">{event.title}</h2>
          <p className="mt-2 text-lg text-slate-600">{event.subtitle}</p>
          <div className="mt-6 grid grid-cols-2 gap-4 max-sm:grid-cols-1">
            <Metric label="Date" value={shortDate(event.eventDate)} />
            <Metric label="Time" value={`${event.startTime} to ${event.endTime}`} />
            <Metric label="Venue" value={event.venue} />
            <Metric label="Participants" value={`${event.registeredCount} / ${event.maxParticipants}`} />
          </div>
          <h3 className="mt-6 text-sm font-bold uppercase tracking-wide text-slate-600">About This Event</h3>
          <p className="mt-3 leading-7 text-slate-700">{event.description}</p>
        </div>
      </article>
    </div>
  )
}

function titleCase(value: string) {
  return value.toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())
}
