import { BarChart3, RefreshCw, Search, UserCheck, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../app/auth/authContext'
import type { AttendanceRanking, AttendanceRosterItem, AttendanceStatus, EventItem } from '../../entities/soms/types'
import { backendAssetUrl, apiClient } from '../../lib/apiClient'
import { shortDate } from '../../lib/format'
import { cn } from '../../shared/lib/cn'
import { Badge } from '../../shared/ui/Badge'
import { Button } from '../../shared/ui/Button'
import { Card } from '../../shared/ui/Card'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Metric } from '../../shared/ui/Metric'
import { PageHeader } from '../../shared/ui/PageHeader'

export function AttendancePage() {
  const { user } = useAuth()
  const [rankings, setRankings] = useState<AttendanceRanking[]>([])
  const [events, setEvents] = useState<EventItem[]>([])
  const [selectedOrganizationId, setSelectedOrganizationId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [eventsLoading, setEventsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recordingEvent, setRecordingEvent] = useState<EventItem | null>(null)

  const selectedRanking = useMemo(() => {
    return rankings.find((ranking) => ranking.organization.id === selectedOrganizationId) ?? rankings[0] ?? null
  }, [rankings, selectedOrganizationId])

  const loadRankings = useCallback(async () => {
    if (!user) {
      return
    }
    setLoading(true)
    setError(null)
    try {
      const path = user.role === 'ADMIN' ? '/admin/attendance/organizations' : '/member/attendance'
      const nextRankings = await apiClient<AttendanceRanking[]>(path)
      setRankings(nextRankings)
      setSelectedOrganizationId((current) => {
        if (current && nextRankings.some((ranking) => ranking.organization.id === current)) {
          return current
        }
        return nextRankings[0]?.organization.id ?? null
      })
    } catch {
      setError('Unable to load attendance analytics right now.')
    } finally {
      setLoading(false)
    }
  }, [user])

  const loadOrganizationEvents = useCallback(async (organizationId: string) => {
    setEventsLoading(true)
    try {
      setEvents(await apiClient<EventItem[]>(`/admin/attendance/organizations/${organizationId}/events`))
    } catch {
      setEvents([])
    } finally {
      setEventsLoading(false)
    }
  }, [])

  const refreshSelectedAttendance = useCallback(async () => {
    await loadRankings()
    if (selectedOrganizationId) {
      await loadOrganizationEvents(selectedOrganizationId)
    }
  }, [loadOrganizationEvents, loadRankings, selectedOrganizationId])

  useEffect(() => {
    void loadRankings()
  }, [loadRankings])

  useEffect(() => {
    if (user?.role === 'ADMIN' && selectedOrganizationId) {
      void loadOrganizationEvents(selectedOrganizationId)
    } else {
      setEvents([])
    }
  }, [loadOrganizationEvents, selectedOrganizationId, user?.role])

  if (!user) {
    return null
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Attendance & Analytics"
        subtitle="Track organization attendance and member participation"
        actions={
          <Button onClick={loadRankings} type="button" variant="soft">
            <RefreshCw className="size-4" />
            Refresh
          </Button>
        }
      />
      <h2 className="flex items-center gap-3 px-4 text-xl font-bold text-slate-950">
        <BarChart3 className="size-5" strokeWidth={2} />
        Organization Activity Rankings
      </h2>
      {loading ? <EmptyState message="Loading attendance analytics..." /> : null}
      {error ? <EmptyState message={error} /> : null}
      {!loading && !error && rankings.length === 0 ? <EmptyState message="No attendance analytics available yet" /> : null}
      {!loading && !error && rankings.length > 0 ? (
        <section className="grid grid-cols-3 gap-5 max-xl:grid-cols-2 max-lg:grid-cols-1">
          {rankings.map((ranking) => {
            const selected = ranking.organization.id === selectedRanking?.organization.id
            return (
              <Card
                className={cn(
                  'relative min-h-64 cursor-pointer p-5 transition hover:-translate-y-0.5 hover:border-blue-200',
                  selected && 'border-soms-blue ring-2 ring-blue-100',
                )}
                key={ranking.organization.id}
                onClick={() => setSelectedOrganizationId(ranking.organization.id)}
              >
                <span className="absolute right-5 top-5 grid size-7 place-items-center rounded-full bg-amber-100 font-bold text-amber-700">
                  #{ranking.rank}
                </span>
                <div className="flex items-center gap-3 pr-10">
                  <img className="size-13 rounded-full object-cover" alt="" src={backendAssetUrl(ranking.organization.logoUrl)} />
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-slate-950">{ranking.organization.name}</h3>
                    <p className="text-sm text-slate-700">{ranking.organization.abbreviation}</p>
                  </div>
                </div>
                <div className="mt-6 flex items-center justify-between text-sm">
                  <span>Attendance Rate</span>
                  <strong className={ranking.attendanceRate >= 75 ? 'text-emerald-600' : 'text-red-600'}>
                    {ranking.attendanceRate}%
                  </strong>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-soms-soft">
                  <span
                    className={cn('block h-full', ranking.attendanceRate >= 75 ? 'bg-emerald-500' : 'bg-red-500')}
                    style={{ width: `${ranking.attendanceRate}%` }}
                  />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <Metric label="Active Members" value={ranking.organization.activeMembers} />
                  <Metric label="Total Events" value={ranking.totalEvents} />
                  <Metric label="Unique Attendees" value={ranking.uniqueAttendees} />
                  <Metric label="Avg/Event" value={ranking.averagePerEvent} />
                </div>
              </Card>
            )
          })}
        </section>
      ) : null}
      {user.role === 'ADMIN' && selectedRanking ? (
        <Card className="overflow-hidden">
          <div className="flex min-h-28 items-center gap-4 bg-soms-blue p-6 text-white">
            <img className="size-16 rounded-full object-cover" alt="" src={backendAssetUrl(selectedRanking.organization.logoUrl)} />
            <div>
              <h2 className="text-2xl font-bold">{selectedRanking.organization.name}</h2>
              <p>Event Attendance Details</p>
            </div>
          </div>
          {eventsLoading ? (
            <EmptyState message="Loading event attendance..." />
          ) : events.length === 0 ? (
            <EmptyState message="No events found for this organization" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-left text-xs uppercase tracking-widest text-slate-600">
                    <th className="p-5">Event</th>
                    <th className="p-5">Date</th>
                    <th className="p-5">Status</th>
                    <th className="p-5">RSVPs</th>
                    <th className="p-5">Attendance</th>
                    <th className="p-5">Rate</th>
                    <th className="p-5">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => {
                    const activeMembers = selectedRanking.organization.activeMembers
                    const rate = activeMembers === 0 ? 0 : Math.min(100, Math.round((event.attendanceCount / activeMembers) * 100))
                    return (
                      <tr className="border-t border-slate-100" key={event.id}>
                        <td className="p-5 font-semibold">{event.title}</td>
                        <td className="p-5">{shortDate(event.eventDate)}</td>
                        <td className="p-5"><Badge>{titleCase(event.status)}</Badge></td>
                        <td className="p-5">{event.registeredCount} / {event.maxParticipants}</td>
                        <td className="p-5">{event.attendanceCount}</td>
                        <td className={cn('p-5 font-bold', rate >= 75 ? 'text-emerald-600' : 'text-red-600')}>{rate}%</td>
                        <td className="p-5">
                          <Button onClick={() => setRecordingEvent(event)} type="button" variant="soft">
                            <UserCheck className="size-4" />
                            Record
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : null}
      {recordingEvent ? (
        <AttendanceRosterModal
          event={recordingEvent}
          onClose={() => setRecordingEvent(null)}
          onRecorded={refreshSelectedAttendance}
        />
      ) : null}
    </div>
  )
}

function titleCase(value: string) {
  return value.toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())
}

function AttendanceRosterModal({
  event,
  onClose,
  onRecorded,
}: {
  event: EventItem
  onClose: () => void
  onRecorded: () => Promise<void>
}) {
  const [roster, setRoster] = useState<AttendanceRosterItem[]>([])
  const [loading, setLoading] = useState(true)
  const [savingUserId, setSavingUserId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState<string | null>(null)

  const presentCount = useMemo(() => roster.filter((item) => item.status === 'present').length, [roster])
  const visibleRoster = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) {
      return roster
    }
    return roster.filter((item) => {
      const searchable = `${item.fullName} ${item.email} ${item.studentId ?? ''} ${item.program ?? ''}`.toLowerCase()
      return searchable.includes(normalized)
    })
  }, [query, roster])

  const loadRoster = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setRoster(await apiClient<AttendanceRosterItem[]>(`/admin/attendance/events/${event.id}/roster`))
    } catch {
      setError('Unable to load the attendance roster.')
    } finally {
      setLoading(false)
    }
  }, [event.id])

  useEffect(() => {
    void loadRoster()
  }, [loadRoster])

  async function markAttendance(userId: string, status: AttendanceStatus) {
    setSavingUserId(userId)
    setError(null)
    try {
      const updated = await apiClient<AttendanceRosterItem>(`/admin/attendance/events/${event.id}/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })
      setRoster((current) => current.map((item) => (item.userId === userId ? updated : item)))
      await onRecorded()
    } catch {
      setError('Unable to update attendance. Please try again.')
    } finally {
      setSavingUserId(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4">
      <article className="relative flex max-h-[92vh] w-[min(920px,96vw)] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl shadow-slate-950/25">
        <button className="absolute right-5 top-5 z-10 grid size-10 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25" onClick={onClose} type="button">
          <X className="size-5" />
        </button>
        <div className="bg-soms-blue p-6 text-white">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-100">{event.organizationAbbreviation}</span>
          <h2 className="mt-2 pr-14 text-2xl font-bold">{event.title}</h2>
          <div className="mt-4 flex flex-wrap gap-3 text-sm text-blue-50">
            <span>{shortDate(event.eventDate)}</span>
            <span>{event.startTime || 'N/A'} to {event.endTime || 'N/A'}</span>
            <span>{presentCount} present</span>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="grid gap-4 border-b border-slate-100 p-5">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                className="h-12 w-full rounded-lg border border-soms-border bg-white pl-11 pr-4 text-sm outline-none transition focus:border-soms-blue"
                onChange={(searchEvent) => setQuery(searchEvent.target.value)}
                placeholder="Search by name, email, student ID, or program"
                value={query}
              />
            </label>
            {error ? <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p> : null}
          </div>
          {loading ? (
            <EmptyState message="Loading attendance roster..." />
          ) : roster.length === 0 ? (
            <EmptyState message="No active members found for this event organization" />
          ) : visibleRoster.length === 0 ? (
            <EmptyState message="No roster members match your search" />
          ) : (
            <div className="min-h-0 overflow-auto">
              <table className="w-full min-w-[760px] border-collapse">
                <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase tracking-widest text-slate-600">
                  <tr>
                    <th className="p-5">Member</th>
                    <th className="p-5">Program</th>
                    <th className="p-5">Status</th>
                    <th className="p-5">Check-in</th>
                    <th className="p-5">Record</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRoster.map((item) => {
                    const saving = savingUserId === item.userId
                    return (
                      <tr className="border-t border-slate-100" key={item.userId}>
                        <td className="p-5">
                          <strong className="block text-slate-950">{item.fullName}</strong>
                          <span className="mt-1 block text-sm text-slate-600">{item.studentId || item.email}</span>
                        </td>
                        <td className="p-5">{item.program || 'N/A'}{item.yearLevel ? `, Year ${item.yearLevel}` : ''}</td>
                        <td className="p-5">
                          <Badge className={item.status === 'present' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'}>
                            {titleCase(item.status)}
                          </Badge>
                        </td>
                        <td className="p-5 text-sm text-slate-600">{item.checkedInAt ? formatCheckIn(item.checkedInAt) : 'Not checked in'}</td>
                        <td className="p-5">
                          <div className="flex flex-wrap gap-2">
                            <Button
                              className="min-h-10 px-4"
                              disabled={saving || item.status === 'present'}
                              onClick={() => markAttendance(item.userId, 'present')}
                              type="button"
                              variant="success"
                            >
                              Present
                            </Button>
                            <Button
                              className="min-h-10 px-4"
                              disabled={saving || item.status === 'absent'}
                              onClick={() => markAttendance(item.userId, 'absent')}
                              type="button"
                              variant="soft"
                            >
                              Absent
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </article>
    </div>
  )
}

function formatCheckIn(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
}
