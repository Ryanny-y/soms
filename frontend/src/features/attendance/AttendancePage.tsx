import { BarChart3, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../app/auth/authContext'
import type { AttendanceRanking, EventItem } from '../../entities/soms/types'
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
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => {
                    const rate = event.registeredCount === 0 ? 0 : Math.round((event.attendanceCount / event.registeredCount) * 100)
                    return (
                      <tr className="border-t border-slate-100" key={event.id}>
                        <td className="p-5 font-semibold">{event.title}</td>
                        <td className="p-5">{shortDate(event.eventDate)}</td>
                        <td className="p-5"><Badge>{titleCase(event.status)}</Badge></td>
                        <td className="p-5">{event.registeredCount} / {event.maxParticipants}</td>
                        <td className="p-5">{event.attendanceCount}</td>
                        <td className={cn('p-5 font-bold', rate >= 75 ? 'text-emerald-600' : 'text-red-600')}>{rate}%</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : null}
    </div>
  )
}

function titleCase(value: string) {
  return value.toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())
}
