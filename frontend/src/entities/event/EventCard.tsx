import { CalendarDays, Clock, MapPin, Users } from 'lucide-react'
import { backendAssetUrl } from '../../lib/apiClient'
import { shortDate, truncate } from '../../lib/format'
import { Badge } from '../../shared/ui/Badge'
import type { EventItem } from '../soms/types'

export function EventCard({ event, onOpen }: { event: EventItem; onOpen: () => void }) {
  return (
    <button className="overflow-hidden rounded-xl bg-white text-left shadow-sm shadow-slate-950/10" onClick={onOpen} type="button">
      <div className="relative">
        <img className="h-52 w-full object-cover" alt="" src={backendAssetUrl(event.bannerUrl)} />
        <Badge className="absolute left-3 top-3 bg-white">{titleCase(event.status)}</Badge>
      </div>
      <div className="grid gap-3 p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-soms-blue-dark">
          <img className="size-6 rounded-full object-cover" alt="" src={backendAssetUrl(event.organizationLogoUrl)} />
          {event.organizationAbbreviation}
        </div>
        <div>
          <h3 className="text-lg font-bold text-soms-blue-dark">{event.title}</h3>
          <p className="mt-1 text-sm text-slate-700">{truncate(event.subtitle, 74)}</p>
        </div>
        <dl className="grid grid-cols-[22px_1fr] gap-x-2 gap-y-2 text-sm text-slate-700">
          <dt><CalendarDays className="size-5" strokeWidth={1.8} /></dt>
          <dd>{shortDate(event.eventDate)}</dd>
          <dt><Clock className="size-5" strokeWidth={1.8} /></dt>
          <dd>
            {event.startTime} to {event.endTime}
          </dd>
          <dt><MapPin className="size-5" strokeWidth={1.8} /></dt>
          <dd>{event.venue}</dd>
          <dt><Users className="size-5" strokeWidth={1.8} /></dt>
          <dd>
            {event.registeredCount}/{event.maxParticipants}
          </dd>
        </dl>
      </div>
    </button>
  )
}

function titleCase(value: string) {
  return value.toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())
}
