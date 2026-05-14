import { CalendarPlus, MessageSquareText, RefreshCw, Star, X } from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../app/auth/authContext'
import { EventCard } from '../../entities/event/EventCard'
import type { EventItem, FeedbackSubmissionRequest, MemberFeedbackEvent, Organization } from '../../entities/soms/types'
import { apiClient } from '../../lib/apiClient'
import { shortDate } from '../../lib/format'
import { Card } from '../../shared/ui/Card'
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
  const [feedbackEvents, setFeedbackEvents] = useState<MemberFeedbackEvent[]>([])
  const [feedbackEvent, setFeedbackEvent] = useState<MemberFeedbackEvent | null>(null)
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
      const [nextEvents, nextOrganizations, nextFeedbackEvents] = await Promise.all([
        apiClient<EventItem[]>(`${basePath}/events`),
        apiClient<Organization[]>(`${basePath}/organizations`),
        user.role === 'MEMBER' ? apiClient<MemberFeedbackEvent[]>('/member/feedback/events') : Promise.resolve([]),
      ])
      setEvents(nextEvents)
      setOrganizations(nextOrganizations)
      setFeedbackEvents(nextFeedbackEvents)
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

  async function submitFeedback(request: FeedbackSubmissionRequest) {
    if (!feedbackEvent) {
      return
    }
    await apiClient(`/member/events/${feedbackEvent.event.id}/feedback`, {
      method: 'POST',
      body: JSON.stringify(request),
    })
    setFeedbackEvents((current) =>
      current.map((item) =>
        item.event.id === feedbackEvent.event.id
          ? { ...item, submitted: true, rating: request.rating, comment: request.comment }
          : item,
      ),
    )
    setFeedbackEvent(null)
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
      {user.role === 'MEMBER' && !loading && !error ? (
        <Card className="grid gap-4 p-6">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-soms-blue-dark">
              <MessageSquareText className="size-5" />
              Event Feedback
            </h2>
            <p className="mt-1 text-sm text-slate-600">Share feedback for completed events you attended.</p>
          </div>
          {feedbackEvents.length === 0 ? <EmptyState message="No events are eligible for feedback yet" /> : null}
          {feedbackEvents.length > 0 ? (
            <div className="grid gap-3">
              {feedbackEvents.map((item) => (
                <article className="flex items-center justify-between gap-4 rounded-xl border border-soms-border bg-soms-soft p-4 max-md:flex-col max-md:items-start" key={item.event.id}>
                  <div className="min-w-0">
                    <strong className="block truncate text-soms-blue-dark">{item.event.title}</strong>
                    <p className="mt-1 text-sm text-slate-600">
                      {item.event.organizationAbbreviation} · {shortDate(item.event.eventDate)}
                    </p>
                    {item.submitted && item.rating ? (
                      <p className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-amber-600">
                        <Star className="size-4 fill-amber-400 text-amber-400" />
                        Your rating: {item.rating}/5
                      </p>
                    ) : null}
                  </div>
                  <Button onClick={() => setFeedbackEvent(item)} type="button" variant={item.submitted ? 'soft' : 'primary'}>
                    <MessageSquareText className="size-4" />
                    {item.submitted ? 'Edit Feedback' : 'Submit Feedback'}
                  </Button>
                </article>
              ))}
            </div>
          ) : null}
        </Card>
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
      {feedbackEvent ? (
        <FeedbackFormModal
          feedbackEvent={feedbackEvent}
          onClose={() => setFeedbackEvent(null)}
          onSubmit={submitFeedback}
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

function FeedbackFormModal({
  feedbackEvent,
  onClose,
  onSubmit,
}: {
  feedbackEvent: MemberFeedbackEvent
  onClose: () => void
  onSubmit: (request: FeedbackSubmissionRequest) => Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const [rating, setRating] = useState(feedbackEvent.rating ?? 5)
  const [comment, setComment] = useState(feedbackEvent.comment ?? '')
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await onSubmit({ rating, comment: comment.trim() || undefined })
    } catch {
      setError('Unable to submit feedback. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4">
      <article className="relative w-[min(560px,96vw)] overflow-hidden rounded-2xl bg-white shadow-2xl shadow-slate-950/25">
        <button className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200" onClick={onClose} type="button">
          <X className="size-5" />
        </button>
        <div className="bg-soms-blue p-6 pr-16 text-white">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-100">{feedbackEvent.event.organizationAbbreviation}</span>
          <h2 className="mt-2 text-2xl font-bold">{feedbackEvent.event.title}</h2>
          <p className="mt-1 text-sm text-blue-50">{shortDate(feedbackEvent.event.eventDate)}</p>
        </div>
        <form className="grid gap-5 p-6" onSubmit={submit}>
          <fieldset className="grid gap-3">
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-600">Rating</legend>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  className={`inline-flex min-h-11 items-center gap-1 rounded-lg px-4 font-bold transition ${rating === value ? 'bg-amber-100 text-amber-700 ring-2 ring-amber-300' : 'bg-soms-soft text-slate-700 hover:bg-blue-50'}`}
                  key={value}
                  onClick={() => setRating(value)}
                  type="button"
                >
                  <Star className={rating >= value ? 'size-4 fill-amber-400 text-amber-400' : 'size-4 text-slate-400'} />
                  {value}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="grid gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            Comment
            <textarea
              className="min-h-32 rounded-xl border border-soms-border bg-soms-soft p-4 text-sm font-normal normal-case outline-none transition focus:border-soms-blue"
              onChange={(inputEvent) => setComment(inputEvent.target.value)}
              placeholder="Share what worked well or what could improve..."
              value={comment}
            />
          </label>
          {error ? <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p> : null}
          <div className="flex justify-end gap-3">
            <Button onClick={onClose} type="button" variant="soft">
              Cancel
            </Button>
            <Button disabled={saving} type="submit">
              <MessageSquareText className="size-4" />
              {saving ? 'Submitting...' : feedbackEvent.submitted ? 'Update Feedback' : 'Submit Feedback'}
            </Button>
          </div>
        </form>
      </article>
    </div>
  )
}
