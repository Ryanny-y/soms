import { AlertTriangle, BarChart3, CalendarDays, MessageSquareText, RefreshCw, Search, Star } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { EventEvaluationSummary, FeedbackEvaluationsData, FeedbackResponse } from '../../entities/soms/types'
import { apiClient, backendAssetUrl } from '../../lib/apiClient'
import { shortDate } from '../../lib/format'
import { cn } from '../../shared/lib/cn'
import { Badge } from '../../shared/ui/Badge'
import { Button } from '../../shared/ui/Button'
import { Card } from '../../shared/ui/Card'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Metric } from '../../shared/ui/Metric'
import { PageHeader } from '../../shared/ui/PageHeader'

const emptyFeedback: FeedbackEvaluationsData = {
  summary: {
    totalResponses: 0,
    averageRating: 0,
    evaluatedEvents: 0,
    flaggedComments: 0,
  },
  evaluations: [],
}

export function FeedbackPage() {
  const [data, setData] = useState<FeedbackEvaluationsData>(emptyFeedback)
  const [query, setQuery] = useState('')
  const [organizationId, setOrganizationId] = useState('ALL')
  const [eventId, setEventId] = useState('ALL')
  const [rating, setRating] = useState('ALL')
  const [selectedId, setSelectedId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadFeedback = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const nextData = await apiClient<FeedbackEvaluationsData>('/admin/feedback/evaluations')
      setData(nextData)
      setSelectedId((current) => {
        if (current && nextData.evaluations.some((evaluation) => evaluation.event.id === current)) {
          return current
        }
        return nextData.evaluations[0]?.event.id ?? ''
      })
    } catch {
      setError('Unable to load feedback evaluations right now.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadFeedback()
  }, [loadFeedback])

  const organizations = useMemo(() => {
    const unique = new Map<string, string>()
    data.evaluations.forEach((evaluation) => {
      unique.set(evaluation.event.organizationId, evaluation.event.organizationName)
    })
    return [...unique.entries()].map(([id, name]) => ({ id, name }))
  }, [data.evaluations])

  const filteredEvaluations = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return data.evaluations.filter((evaluation) => {
      const matchesOrganization = organizationId === 'ALL' || evaluation.event.organizationId === organizationId
      const matchesEvent = eventId === 'ALL' || evaluation.event.id === eventId
      const matchesRating = rating === 'ALL' || evaluation.averageRating >= Number(rating)
      const searchable = `${evaluation.event.title} ${evaluation.event.organizationName} ${evaluation.event.description}`.toLowerCase()
      return matchesOrganization && matchesEvent && matchesRating && searchable.includes(normalizedQuery)
    })
  }, [data.evaluations, eventId, organizationId, query, rating])

  const selectedEvaluation = filteredEvaluations.find((evaluation) => evaluation.event.id === selectedId) ?? filteredEvaluations[0] ?? null

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Feedback & Evaluation"
        subtitle="Review event feedback, satisfaction ratings, and student comments."
        actions={
          <Button onClick={loadFeedback} type="button" variant="soft">
            <RefreshCw className="size-4" />
            Refresh
          </Button>
        }
      />

      <section className="grid grid-cols-4 gap-4 max-xl:grid-cols-2 max-sm:grid-cols-1">
        <MetricCard icon={MessageSquareText} label="Total Responses" value={data.summary.totalResponses} />
        <MetricCard icon={Star} label="Average Rating" value={`${data.summary.averageRating.toFixed(1)} / 5`} />
        <MetricCard icon={CalendarDays} label="Evaluated Events" value={data.summary.evaluatedEvents} />
        <MetricCard icon={AlertTriangle} label="Flagged Comments" value={data.summary.flaggedComments} />
      </section>

      <Card className="grid gap-4 p-5">
        <div className="grid grid-cols-[1fr_220px_220px_170px] gap-4 max-xl:grid-cols-2 max-lg:grid-cols-1">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              className="h-12 w-full rounded-xl border border-soms-border bg-white pl-11 pr-4 text-sm outline-none transition focus:border-soms-blue"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search events, organizations, or notes..."
              value={query}
            />
          </label>
          <select className="h-12 rounded-xl border border-soms-border bg-white px-4 text-sm" onChange={(event) => setOrganizationId(event.target.value)} value={organizationId}>
            <option value="ALL">All Organizations</option>
            {organizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </select>
          <select className="h-12 rounded-xl border border-soms-border bg-white px-4 text-sm" onChange={(event) => setEventId(event.target.value)} value={eventId}>
            <option value="ALL">All Events</option>
            {data.evaluations.map((evaluation) => (
              <option key={evaluation.event.id} value={evaluation.event.id}>
                {evaluation.event.title}
              </option>
            ))}
          </select>
          <select className="h-12 rounded-xl border border-soms-border bg-white px-4 text-sm" onChange={(event) => setRating(event.target.value)} value={rating}>
            <option value="ALL">All Ratings</option>
            <option value="4">4.0 and up</option>
            <option value="3">3.0 and up</option>
            <option value="2">2.0 and up</option>
          </select>
        </div>
      </Card>

      {loading ? <EmptyState message="Loading feedback evaluations..." /> : null}
      {error ? <EmptyState message={error} /> : null}

      {!loading && !error ? (
        <section className="grid grid-cols-[1.2fr_0.8fr] gap-6 max-xl:grid-cols-1">
          <Card className="overflow-hidden">
            <div className="flex min-h-16 items-center justify-between gap-4 border-b border-soms-border px-5">
              <h2 className="flex items-center gap-2 font-bold text-soms-blue-dark">
                <BarChart3 className="size-5" />
                Event Evaluation Results
              </h2>
              <span className="text-sm text-slate-600">{filteredEvaluations.length} shown</span>
            </div>
            {filteredEvaluations.length === 0 ? (
              <EmptyState message="No evaluations match your filters" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-left text-xs uppercase tracking-widest text-slate-600">
                      <th className="p-5">Event</th>
                      <th className="p-5">Organization</th>
                      <th className="p-5">Date</th>
                      <th className="p-5">Responses</th>
                      <th className="p-5">Rating</th>
                      <th className="p-5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEvaluations.map((evaluation) => (
                      <EvaluationRow
                        evaluation={evaluation}
                        key={evaluation.event.id}
                        onSelect={() => setSelectedId(evaluation.event.id)}
                        selected={selectedEvaluation?.event.id === evaluation.event.id}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <EvaluationDetail evaluation={selectedEvaluation} />
        </section>
      ) : null}
    </div>
  )
}

function MetricCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof MessageSquareText
  label: string
  value: number | string
}) {
  return (
    <Card className="grid min-h-32 content-center gap-3 p-5">
      <span className="grid size-11 place-items-center rounded-xl bg-blue-100 text-soms-blue">
        <Icon className="size-5" />
      </span>
      <Metric label={label} value={value} />
    </Card>
  )
}

function EvaluationRow({
  evaluation,
  onSelect,
  selected,
}: {
  evaluation: EventEvaluationSummary
  onSelect: () => void
  selected: boolean
}) {
  return (
    <tr className={cn('cursor-pointer border-t border-slate-100 transition hover:bg-blue-50/60', selected && 'bg-blue-50')} onClick={onSelect}>
      <td className="p-5">
        <div className="flex min-w-0 items-center gap-3">
          <img className="size-11 rounded-full object-cover" alt="" src={backendAssetUrl(evaluation.event.organizationLogoUrl)} />
          <div className="min-w-0">
            <strong className="block truncate text-slate-950">{evaluation.event.title}</strong>
            <span className="mt-1 block truncate text-sm text-slate-600">{evaluation.event.subtitle}</span>
          </div>
        </div>
      </td>
      <td className="p-5 text-sm font-semibold text-soms-blue-dark">{evaluation.event.organizationAbbreviation}</td>
      <td className="p-5 text-sm text-slate-700">{shortDate(evaluation.event.eventDate)}</td>
      <td className="p-5 font-bold text-slate-950">{evaluation.responseCount}</td>
      <td className="p-5">
        <span className="inline-flex items-center gap-1 font-bold text-amber-600">
          <Star className="size-4 fill-amber-400 text-amber-400" />
          {evaluation.averageRating.toFixed(1)}
        </span>
      </td>
      <td className="p-5">
        <SentimentBadge sentiment={evaluation.sentiment} />
      </td>
    </tr>
  )
}

function EvaluationDetail({ evaluation }: { evaluation: EventEvaluationSummary | null }) {
  if (!evaluation) {
    return (
      <Card className="grid min-h-96 place-items-center p-6">
        <EmptyState message="Select an event evaluation" />
      </Card>
    )
  }

  const maxCount = Math.max(...evaluation.ratingBreakdown.map((item) => item.count), 1)
  const flaggedCount = evaluation.comments.filter((comment) => comment.flagged).length

  return (
    <Card className="grid gap-6 p-6">
      <div className="flex items-start gap-4">
        <img className="size-14 rounded-full object-cover" alt="" src={backendAssetUrl(evaluation.event.organizationLogoUrl)} />
        <div className="min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{evaluation.event.organizationName}</span>
          <h2 className="mt-1 text-xl font-bold text-soms-blue-dark">{evaluation.event.title}</h2>
          <p className="mt-1 text-sm text-slate-600">{shortDate(evaluation.event.eventDate)} · {evaluation.event.venue}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-1">
        <MiniStat label="Responses" value={evaluation.responseCount} />
        <MiniStat label="Average" value={evaluation.averageRating.toFixed(1)} />
        <MiniStat label="Flagged" value={flaggedCount} />
      </div>

      <section>
        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-600">
          <Star className="size-4 text-soms-blue" />
          Rating Breakdown
        </h3>
        <div className="mt-4 grid gap-3">
          {evaluation.ratingBreakdown.map((item) => (
            <div className="grid grid-cols-[52px_1fr_32px] items-center gap-3 text-sm" key={item.rating}>
              <span className="font-bold text-slate-700">{item.rating} star</span>
              <span className="h-2 overflow-hidden rounded-full bg-soms-soft">
                <span className="block h-full rounded-full bg-soms-blue" style={{ width: `${(item.count / maxCount) * 100}%` }} />
              </span>
              <span className="text-right font-bold text-slate-950">{item.count}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-soms-soft p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-600">
          <BarChart3 className="size-4 text-soms-blue" />
          Response Trend
        </h3>
        <div className="mt-5 grid h-28 grid-cols-7 items-end gap-2">
          {[30, 54, 45, 72, 60, 84, 68].map((height, index) => (
            <span className="rounded-t-md bg-soms-blue/80" key={index} style={{ height: `${height}%` }} />
          ))}
        </div>
      </section>

      <section>
        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-600">
          <MessageSquareText className="size-4 text-soms-blue" />
          Recent Comments
        </h3>
        <div className="mt-4 grid gap-3">
          {evaluation.comments.length === 0 ? <EmptyState message="No comments for this event yet" /> : null}
          {evaluation.comments.map((comment) => (
            <CommentItem comment={comment} key={comment.id} />
          ))}
        </div>
      </section>
    </Card>
  )
}

function MiniStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl bg-soms-soft p-4">
      <span className="text-xs font-semibold text-slate-600">{label}</span>
      <strong className="mt-1 block text-2xl text-soms-blue-dark">{value}</strong>
    </div>
  )
}

function CommentItem({ comment }: { comment: FeedbackResponse }) {
  return (
    <article className={cn('rounded-xl border border-soms-border bg-white p-4', comment.flagged && 'border-amber-200 bg-amber-50')}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <strong className="text-sm text-slate-950">{comment.respondentName}</strong>
          <p className="mt-1 text-xs text-slate-600">{new Date(comment.submittedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>
        </div>
        <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600">
          <Star className="size-4 fill-amber-400 text-amber-400" />
          {comment.rating}
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-700">{comment.comment}</p>
      {comment.flagged ? (
        <Badge className="mt-3 bg-amber-100 text-amber-700">
          <AlertTriangle className="size-3.5" />
          Flagged
        </Badge>
      ) : null}
    </article>
  )
}

function SentimentBadge({ sentiment }: { sentiment: EventEvaluationSummary['sentiment'] }) {
  const label = sentiment === 'needs_attention' ? 'Needs Attention' : sentiment === 'mixed' ? 'Mixed' : 'Positive'
  const className = sentiment === 'needs_attention'
    ? 'bg-red-100 text-red-700'
    : sentiment === 'mixed'
      ? 'bg-amber-100 text-amber-700'
      : 'bg-emerald-100 text-emerald-700'

  return <Badge className={className}>{label}</Badge>
}
