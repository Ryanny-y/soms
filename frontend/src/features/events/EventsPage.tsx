import { CalendarPlus, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../app/auth/authContext'
import { EventCard } from '../../entities/event/EventCard'
import type { EventItem, Organization } from '../../entities/soms/types'
import { apiClient } from '../../lib/apiClient'
import { Button } from '../../shared/ui/Button'
import { EmptyState } from '../../shared/ui/EmptyState'
import { PageHeader } from '../../shared/ui/PageHeader'
import { EventDetailsModal } from './EventDetailsModal'
import { EventFormModal } from './EventFormModal'

export function EventsPage() {
  const { user } = useAuth()
  const [events, setEvents] = useState<EventItem[]>([])
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('ALL')
  const [organizationId, setOrganizationId] = useState('ALL')
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null)
  const [formEvent, setFormEvent] = useState<EventItem | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  const loadData = useCallback(async () => {
    if (!user) {
      return
    }
    setLoading(true)
    setError(null)
    try {
      const basePath = user.role === 'ADMIN' ? '/admin' : '/member'
      const [nextEvents, nextOrganizations] = await Promise.all([
        apiClient<EventItem[]>(`${basePath}/events`),
        apiClient<Organization[]>(`${basePath}/organizations`),
      ])
      setEvents(nextEvents)
      setOrganizations(nextOrganizations)
    } catch {
      setError('Unable to load events right now.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const visibleEvents = useMemo(() => {
    return events.filter((event) => {
      const organizationVisible = organizationId === 'ALL' || event.organizationId === organizationId
      const statusVisible = status === 'ALL' || event.status === status
      const query = `${event.title} ${event.organizationName} ${event.description}`.toLowerCase()
      return organizationVisible && statusVisible && query.includes(search.toLowerCase())
    })
  }, [events, organizationId, search, status])

  if (!user) {
    return null
  }

  async function createEvent(formData: FormData) {
    const created = await apiClient<EventItem>('/admin/events', {
      method: 'POST',
      body: normalizeEventForm(formData),
    })
    setEvents((current) => [...current, created].sort(sortEvents))
    setFormOpen(false)
  }

  async function updateEvent(formData: FormData) {
    if (!formEvent) {
      return
    }
    const updated = await apiClient<EventItem>(`/admin/events/${formEvent.id}`, {
      method: 'PUT',
      body: normalizeEventForm(formData),
    })
    setEvents((current) => current.map((event) => (event.id === updated.id ? updated : event)).sort(sortEvents))
    setSelectedEvent(updated)
    setFormEvent(null)
    setFormOpen(false)
  }

  async function deleteEvent(event: EventItem) {
    const confirmed = window.confirm(`Delete ${event.title}?`)
    if (!confirmed) {
      return
    }
    await apiClient(`/admin/events/${event.id}`, { method: 'DELETE' })
    setEvents((current) => current.filter((item) => item.id !== event.id))
    setSelectedEvent(null)
  }

  function openCreateForm() {
    setFormEvent(null)
    setFormOpen(true)
  }

  function openEditForm(event: EventItem) {
    setFormEvent(event)
    setSelectedEvent(null)
    setFormOpen(true)
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Events Calendar"
        subtitle="Browse and manage upcoming organization events and activities"
        actions={
          <>
            {user.role === 'ADMIN' ? (
              <Button onClick={openCreateForm} type="button">
                <CalendarPlus className="size-4" />
                Create Event
              </Button>
            ) : null}
            <Button onClick={loadData} type="button" variant="success">
              <RefreshCw className="size-4" />
              Refresh
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-[1fr_220px_150px] gap-4 max-lg:grid-cols-1">
        <input
          className="h-12 rounded-xl border border-soms-border bg-white px-5 shadow-sm shadow-slate-950/10"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search events by title, organization, or description..."
          value={search}
        />
        <select
          className="h-12 rounded-xl border border-soms-border bg-white px-4 shadow-sm shadow-slate-950/10"
          onChange={(event) => setOrganizationId(event.target.value)}
          value={organizationId}
        >
          <option value="ALL">All Organizations</option>
          {organizations.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.abbreviation || organization.name}
            </option>
          ))}
        </select>
        <select
          className="h-12 rounded-xl border border-soms-border bg-white px-4 shadow-sm shadow-slate-950/10"
          onChange={(event) => setStatus(event.target.value)}
          value={status}
        >
          <option value="ALL">All Events</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="ONGOING">Ongoing</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>
      {loading ? <EmptyState message="Loading events..." /> : null}
      {error ? <EmptyState message={error} /> : null}
      {!loading && !error && visibleEvents.length === 0 ? (
        <EmptyState message="No events found" />
      ) : null}
      {!loading && !error && visibleEvents.length > 0 ? (
        <section className="grid grid-cols-3 gap-6 max-xl:grid-cols-2 max-lg:grid-cols-1">
          {visibleEvents.map((event) => (
            <EventCard event={event} key={event.id} onOpen={() => setSelectedEvent(event)} />
          ))}
        </section>
      ) : null}
      {selectedEvent ? (
        <EventDetailsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onDelete={user.role === 'ADMIN' ? () => deleteEvent(selectedEvent) : undefined}
          onEdit={user.role === 'ADMIN' ? () => openEditForm(selectedEvent) : undefined}
        />
      ) : null}
      {formOpen ? (
        <EventFormModal
          event={formEvent ?? undefined}
          organizations={organizations}
          onClose={() => {
            setFormOpen(false)
            setFormEvent(null)
          }}
          onSubmit={formEvent ? updateEvent : createEvent}
        />
      ) : null}
    </div>
  )
}

function normalizeEventForm(formData: FormData) {
  if (!formData.has('membersOnly')) {
    formData.set('membersOnly', 'false')
  }
  if (!formData.get('maxParticipants')) {
    formData.set('maxParticipants', '0')
  }
  return formData
}

function sortEvents(first: EventItem, second: EventItem) {
  return `${first.eventDate} ${first.startTime}`.localeCompare(`${second.eventDate} ${second.startTime}`)
}
