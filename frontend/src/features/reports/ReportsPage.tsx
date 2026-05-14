import { AlertTriangle, BarChart3, Building2, CalendarDays, MessageSquareText, RefreshCw, Star, UserCheck } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { EventInsight, OrganizationInsight, ReportsInsightsData, ReportsRange, ReportsTrendPoint } from '../../entities/soms/types'
import { apiClient, backendAssetUrl } from '../../lib/apiClient'
import { shortDate } from '../../lib/format'
import { Badge } from '../../shared/ui/Badge'
import { Button } from '../../shared/ui/Button'
import { Card } from '../../shared/ui/Card'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Metric } from '../../shared/ui/Metric'
import { PageHeader } from '../../shared/ui/PageHeader'

const emptyReports: ReportsInsightsData = {
  summary: {
    activeOrganizations: 0,
    activeMembers: 0,
    totalEvents: 0,
    upcomingEvents: 0,
    ongoingEvents: 0,
    completedEvents: 0,
    cancelledEvents: 0,
    totalPresent: 0,
    attendanceRate: 0,
    feedbackResponses: 0,
    averageFeedback: 0,
  },
  eventStatusOverview: [],
  topOrganizations: [],
  needsAttention: [],
  recentEvents: [],
}

const rangeLabels: Record<ReportsRange, string> = {
  all: 'All Time',
  month: 'This Month',
  last30: 'Last 30 Days',
  semester: 'Current Semester',
}

export function ReportsPage() {
  const [range, setRange] = useState<ReportsRange>('all')
  const [data, setData] = useState<ReportsInsightsData>(emptyReports)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadReports = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await apiClient<ReportsInsightsData>(`/admin/reports/insights?range=${range}`))
    } catch {
      setError('Unable to load reports and insights right now.')
    } finally {
      setLoading(false)
    }
  }, [range])

  useEffect(() => {
    void loadReports()
  }, [loadReports])

  const lowRatedEvents = useMemo(
    () => data.recentEvents.filter((event) => event.feedbackResponses > 0 && event.averageFeedback < 3.5),
    [data.recentEvents],
  )

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Reports & Insights"
        subtitle="Executive view of organization activity, attendance, and feedback health."
        actions={
          <>
            <select
              className="h-11 rounded-lg border border-soms-border bg-white px-4 text-sm font-semibold text-slate-700"
              onChange={(event) => setRange(event.target.value as ReportsRange)}
              value={range}
            >
              {(Object.keys(rangeLabels) as ReportsRange[]).map((key) => (
                <option key={key} value={key}>
                  {rangeLabels[key]}
                </option>
              ))}
            </select>
            <Button onClick={loadReports} type="button" variant="soft">
              <RefreshCw className="size-4" />
              Refresh
            </Button>
          </>
        }
      />

      <section className="grid grid-cols-4 gap-4 max-xl:grid-cols-2 max-sm:grid-cols-1">
        <KpiCard icon={Building2} label="Active Organizations" value={data.summary.activeOrganizations} subtext={`${data.summary.activeMembers} active members`} />
        <KpiCard icon={CalendarDays} label="Total Events" value={data.summary.totalEvents} subtext={`${data.summary.completedEvents} completed`} />
        <KpiCard icon={UserCheck} label="Attendance Rate" value={`${data.summary.attendanceRate}%`} subtext={`${data.summary.totalPresent} present records`} />
        <KpiCard icon={Star} label="Average Feedback" value={`${data.summary.averageFeedback.toFixed(1)} / 5`} subtext={`${data.summary.feedbackResponses} responses`} />
      </section>

      {loading ? <EmptyState message="Loading reports and insights..." /> : null}
      {error ? <EmptyState message={error} /> : null}

      {!loading && !error ? (
        <>
          <section className="grid grid-cols-[1.25fr_0.75fr] gap-6 max-xl:grid-cols-1">
            <TopOrganizationsTable organizations={data.topOrganizations} />
            <div className="grid gap-6">
              <EventStatusOverview points={data.eventStatusOverview} />
              <FeedbackHealth responseCount={data.summary.feedbackResponses} averageRating={data.summary.averageFeedback} lowRatedEvents={lowRatedEvents} />
            </div>
          </section>

          <section className="grid grid-cols-[0.85fr_1.15fr] gap-6 max-xl:grid-cols-1">
            <NeedsAttention organizations={data.needsAttention} />
            <RecentEvents events={data.recentEvents} />
          </section>
        </>
      ) : null}
    </div>
  )
}

function KpiCard({
  icon: Icon,
  label,
  value,
  subtext,
}: {
  icon: LucideIcon
  label: string
  value: number | string
  subtext: string
}) {
  return (
    <Card className="grid min-h-32 content-center gap-3 p-5">
      <span className="grid size-11 place-items-center rounded-xl bg-blue-100 text-soms-blue">
        <Icon className="size-5" />
      </span>
      <Metric label={label} value={value} />
      <span className="text-xs font-semibold text-slate-500">{subtext}</span>
    </Card>
  )
}

function TopOrganizationsTable({ organizations }: { organizations: OrganizationInsight[] }) {
  return (
    <Card className="overflow-hidden">
      <SectionTitle icon={BarChart3} title="Top Organizations" subtitle="Ranked by attendance rate and participation" />
      {organizations.length === 0 ? (
        <EmptyState message="No organization activity yet" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-widest text-slate-600">
                <th className="p-5">Organization</th>
                <th className="p-5">Events</th>
                <th className="p-5">Present</th>
                <th className="p-5">Attendance</th>
                <th className="p-5">Feedback</th>
              </tr>
            </thead>
            <tbody>
              {organizations.map((insight) => (
                <tr className="border-t border-slate-100" key={insight.organization.id}>
                  <td className="p-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <img className="size-11 rounded-full object-cover" alt="" src={backendAssetUrl(insight.organization.logoUrl)} />
                      <div className="min-w-0">
                        <strong className="block truncate text-slate-950">{insight.organization.name}</strong>
                        <span className="text-sm text-slate-600">{insight.organization.abbreviation}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-5 font-bold text-soms-blue-dark">{insight.totalEvents}</td>
                  <td className="p-5 font-bold text-soms-blue-dark">{insight.totalPresent}</td>
                  <td className="p-5">
                    <RateBar value={insight.attendanceRate} />
                  </td>
                  <td className="p-5 text-sm font-bold text-amber-600">{insight.feedbackResponses ? `${insight.averageFeedback.toFixed(1)} / 5` : 'None'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function EventStatusOverview({ points }: { points: ReportsTrendPoint[] }) {
  const max = Math.max(...points.map((point) => point.value), 1)

  return (
    <Card className="p-5">
      <SectionTitle icon={CalendarDays} title="Event Status Overview" compact />
      <div className="mt-4 grid gap-4">
        {points.map((point) => (
          <div className="grid grid-cols-[96px_1fr_36px] items-center gap-3 text-sm" key={point.label}>
            <span className="font-semibold text-slate-700">{point.label}</span>
            <span className="h-2 overflow-hidden rounded-full bg-soms-soft">
              <span className="block h-full rounded-full bg-soms-blue" style={{ width: `${(point.value / max) * 100}%` }} />
            </span>
            <strong className="text-right text-soms-blue-dark">{point.value}</strong>
          </div>
        ))}
      </div>
    </Card>
  )
}

function FeedbackHealth({
  responseCount,
  averageRating,
  lowRatedEvents,
}: {
  responseCount: number
  averageRating: number
  lowRatedEvents: EventInsight[]
}) {
  return (
    <Card className="p-5">
      <SectionTitle icon={MessageSquareText} title="Feedback Health" compact />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Metric label="Responses" value={responseCount} />
        <Metric label="Average Rating" value={`${averageRating.toFixed(1)} / 5`} />
      </div>
      <div className="mt-5 grid gap-3">
        {lowRatedEvents.length === 0 ? (
          <p className="rounded-lg bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">No low-rated completed events in this range.</p>
        ) : (
          lowRatedEvents.slice(0, 3).map((event) => (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4" key={event.event.id}>
              <strong className="block truncate text-sm text-slate-950">{event.event.title}</strong>
              <span className="text-xs font-semibold text-amber-700">{event.averageFeedback.toFixed(1)} / 5 average rating</span>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}

function NeedsAttention({ organizations }: { organizations: OrganizationInsight[] }) {
  return (
    <Card className="p-5">
      <SectionTitle icon={AlertTriangle} title="Needs Attention" compact />
      <div className="mt-4 grid gap-3">
        {organizations.length === 0 ? <EmptyState message="No organizations need attention in this range" /> : null}
        {organizations.map((insight) => (
          <article className="rounded-lg border border-soms-border bg-white p-4" key={insight.organization.id}>
            <div className="flex items-start gap-3">
              <img className="size-10 rounded-full object-cover" alt="" src={backendAssetUrl(insight.organization.logoUrl)} />
              <div className="min-w-0 flex-1">
                <strong className="block truncate text-slate-950">{insight.organization.name}</strong>
                <span className="text-sm text-slate-600">{insight.attendanceRate}% attendance &middot; {insight.feedbackResponses} feedback responses</span>
                <div className="mt-3 flex flex-wrap gap-2">
                  {insight.reasons.map((reason) => (
                    <Badge className="bg-amber-100 text-amber-700" key={reason}>
                      {reason}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </Card>
  )
}

function RecentEvents({ events }: { events: EventInsight[] }) {
  return (
    <Card className="overflow-hidden">
      <SectionTitle icon={CalendarDays} title="Recent Event Performance" subtitle="Completed events with attendance and feedback summaries" />
      {events.length === 0 ? (
        <EmptyState message="No completed events in this range" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-widest text-slate-600">
                <th className="p-5">Event</th>
                <th className="p-5">Date</th>
                <th className="p-5">Attendance</th>
                <th className="p-5">Feedback</th>
                <th className="p-5">Rating</th>
              </tr>
            </thead>
            <tbody>
              {events.map((insight) => (
                <tr className="border-t border-slate-100" key={insight.event.id}>
                  <td className="p-5">
                    <strong className="block text-slate-950">{insight.event.title}</strong>
                    <span className="text-sm text-slate-600">{insight.event.organizationAbbreviation}</span>
                  </td>
                  <td className="p-5 text-sm text-slate-700">{shortDate(insight.event.eventDate)}</td>
                  <td className="p-5">
                    <RateBar value={insight.attendanceRate} label={`${insight.presentCount} present`} />
                  </td>
                  <td className="p-5 font-bold text-soms-blue-dark">{insight.feedbackResponses}</td>
                  <td className="p-5 text-sm font-bold text-amber-600">{insight.feedbackResponses ? `${insight.averageFeedback.toFixed(1)} / 5` : 'None'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function RateBar({ value, label }: { value: number; label?: string }) {
  return (
    <div className="grid min-w-32 gap-1">
      <div className="flex items-center justify-between gap-3 text-xs font-bold text-slate-600">
        <span>{label ?? `${value}%`}</span>
        {label ? <span>{value}%</span> : null}
      </div>
      <span className="h-2 overflow-hidden rounded-full bg-soms-soft">
        <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(value, 100)}%` }} />
      </span>
    </div>
  )
}

function SectionTitle({
  icon: Icon,
  title,
  subtitle,
  compact = false,
}: {
  icon: LucideIcon
  title: string
  subtitle?: string
  compact?: boolean
}) {
  return (
    <div className={compact ? '' : 'border-b border-soms-border px-5 py-4'}>
      <h2 className="flex items-center gap-2 text-lg font-bold text-soms-blue-dark">
        <Icon className="size-5" />
        {title}
      </h2>
      {subtitle ? <p className="mt-1 text-sm text-slate-600">{subtitle}</p> : null}
    </div>
  )
}
