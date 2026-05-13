import { CalendarDays, Clock, Edit, FileText, MapPin, Trash2, Users, X } from 'lucide-react'
import type { EventItem } from '../../entities/soms/types'
import { backendAssetUrl } from '../../lib/apiClient'
import { shortDate } from '../../lib/format'
import { Badge } from '../../shared/ui/Badge'
import { Button } from '../../shared/ui/Button'

export function EventDetailsModal({
  event,
  onClose,
  onDelete,
  onEdit,
}: {
  event: EventItem
  onClose: () => void
  onDelete?: () => void
  onEdit?: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4">
      <article className="relative flex max-h-[92vh] w-[min(768px,96vw)] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl shadow-slate-950/25">
        <button className="absolute right-5 top-4 z-10 grid size-11 place-items-center rounded-full bg-slate-950/45 text-white backdrop-blur transition hover:bg-slate-950/65" onClick={onClose} type="button">
          <X className="size-5" strokeWidth={2.2} />
        </button>
        <div className="relative shrink-0">
          <img className="h-80 w-full object-cover max-sm:h-56" alt="" src={backendAssetUrl(event.bannerUrl)} />
          <Badge className="absolute left-5 top-4 rounded-full bg-white px-5 py-2 text-sm normal-case text-soms-blue-dark shadow-sm">
            {titleCase(event.status)}
          </Badge>
        </div>
        <div className="min-h-0 overflow-auto p-8 max-sm:p-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
            <img className="size-14 rounded-full object-cover" alt="" src={backendAssetUrl(event.organizationLogoUrl)} />
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">Organized By</span>
              <strong className="text-lg font-bold text-soms-blue-dark">{event.organizationName}</strong>
            </div>
          </div>
          <h2 className="mt-6 text-3xl font-bold leading-tight text-soms-blue-dark max-sm:text-2xl">{event.title}</h2>
          <p className="mt-3 text-lg leading-7 text-slate-600">{event.subtitle}</p>
          <div className="mt-7 grid grid-cols-2 gap-4 max-sm:grid-cols-1">
            <InfoTile icon={CalendarDays} label="Date" value={shortDate(event.eventDate)} />
            <InfoTile icon={Clock} label="Time" value={`${event.startTime} to ${event.endTime}`} />
            <InfoTile icon={MapPin} label="Venue" value={event.venue} />
            <InfoTile icon={Users} label="Participants" value={`${event.registeredCount} / ${event.maxParticipants}`} />
          </div>
          <h3 className="mt-7 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-600">
            <FileText className="size-5 text-soms-blue" />
            About This Event
          </h3>
          <p className="mt-4 leading-7 text-slate-700">{event.description}</p>
          {onEdit || onDelete ? (
            <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
              {onDelete ? (
                <Button className="bg-red-600 hover:bg-red-500" onClick={onDelete} type="button">
                  <Trash2 className="size-4" />
                  Delete
                </Button>
              ) : null}
              {onEdit ? (
                <Button onClick={onEdit} type="button">
                  <Edit className="size-4" />
                  Edit Event
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </article>
    </div>
  )
}

function InfoTile({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarDays
  label: string
  value: string
}) {
  return (
    <div className="flex min-h-20 gap-4 rounded-xl bg-soms-soft p-5">
      <Icon className="mt-1 size-5 shrink-0 text-soms-blue" strokeWidth={1.9} />
      <div className="min-w-0">
        <span className="block text-xs font-bold uppercase tracking-wider text-slate-600">{label}</span>
        <strong className="mt-1 block break-words text-slate-950">{value || 'N/A'}</strong>
      </div>
    </div>
  )
}

function titleCase(value: string) {
  return value.toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())
}
