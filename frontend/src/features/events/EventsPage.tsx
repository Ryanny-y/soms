import { useMemo, useState } from 'react'
import { events, memberOrganizationIds } from '../../data/demoData'
import { EventCard } from '../../entities/event/EventCard'
import type { EventItem } from '../../entities/soms/types'
import { useAuth } from '../../app/auth/authContext'
import { Button } from '../../shared/ui/Button'
import { EmptyState } from '../../shared/ui/EmptyState'
import { PageHeader } from '../../shared/ui/PageHeader'
import { EventDetailsModal } from './EventDetailsModal'

export function EventsPage() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('ALL')
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null)

  const visibleEvents = useMemo(() => {
    return events.filter((event) => {
      const memberVisible = user?.role === 'ADMIN' || memberOrganizationIds.includes(event.organizationId)
      const statusVisible = status === 'ALL' || event.status === status
      const query = `${event.title} ${event.organizationName} ${event.description}`.toLowerCase()
      return memberVisible && statusVisible && query.includes(search.toLowerCase())
    })
  }, [search, status, user?.role])

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Events Calendar"
        subtitle="Browse and manage upcoming organization events and activities"
        actions={<Button variant="success">⟳ Refresh</Button>}
      />
      <div className="grid grid-cols-[1fr_220px_130px] gap-4 max-lg:grid-cols-1">
        <input
          className="h-12 rounded-xl border border-soms-border bg-white px-5 shadow-sm shadow-slate-950/10"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="⌕ Search events by title, organization, or description..."
          value={search}
        />
        <select className="h-12 rounded-xl border border-soms-border bg-white px-4 shadow-sm shadow-slate-950/10">
          <option>All Organizations</option>
        </select>
        <select
          className="h-12 rounded-xl border border-soms-border bg-white px-4 shadow-sm shadow-slate-950/10"
          onChange={(event) => setStatus(event.target.value)}
          value={status}
        >
          <option value="ALL">All Events</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>
      {visibleEvents.length === 0 ? (
        <EmptyState message="No events found" />
      ) : (
        <section className="grid grid-cols-3 gap-6 max-xl:grid-cols-2 max-lg:grid-cols-1">
          {visibleEvents.map((event) => (
            <EventCard event={event} key={event.id} onOpen={() => setSelectedEvent(event)} />
          ))}
        </section>
      )}
      {selectedEvent ? <EventDetailsModal event={selectedEvent} onClose={() => setSelectedEvent(null)} /> : null}
    </div>
  )
}
