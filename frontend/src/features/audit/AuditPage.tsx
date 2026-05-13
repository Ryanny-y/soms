import { Bell, RefreshCw, Search, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../app/auth/authContext'
import type { AuditLog } from '../../entities/soms/types'
import { apiClient } from '../../lib/apiClient'
import { cn } from '../../shared/lib/cn'
import { Badge } from '../../shared/ui/Badge'
import { Button } from '../../shared/ui/Button'
import { Card } from '../../shared/ui/Card'
import { EmptyState } from '../../shared/ui/EmptyState'
import { PageHeader } from '../../shared/ui/PageHeader'

export function AuditPage() {
  const { user } = useAuth()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const loadLogs = useCallback(async () => {
    if (!user) {
      return
    }
    setLoading(true)
    setError(null)
    try {
      const path = user.role === 'ADMIN' ? '/admin/audit-logs' : '/member/activity'
      setLogs(await apiClient<AuditLog[]>(path))
    } catch {
      setError('Unable to load audit logs right now.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void loadLogs()
  }, [loadLogs])

  const visibleLogs = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) {
      return logs
    }
    return logs.filter((log) => {
      const searchable = `${log.message} ${log.actorName ?? ''} ${log.actorEmail ?? ''} ${log.action} ${log.entityType ?? ''} ${log.ipAddress ?? ''}`.toLowerCase()
      return searchable.includes(normalized)
    })
  }, [logs, query])

  return (
    <div className="grid gap-6">
      <PageHeader
        title={user?.role === 'ADMIN' ? 'Audit Logs' : 'My Activity'}
        subtitle="Review recent system activity and account events."
        actions={
          <Button onClick={loadLogs} type="button" variant="soft">
            <RefreshCw className="size-4" />
            Refresh
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
          <h2 className="flex items-center gap-3 text-xl font-bold text-soms-blue-dark">
            <ShieldCheck className="size-5" />
            System Activity
          </h2>
          <label className="relative block w-full max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              className="h-11 w-full rounded-lg border border-soms-border bg-white pl-11 pr-4 text-sm outline-none transition focus:border-soms-blue"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search logs"
              value={query}
            />
          </label>
        </div>

        {loading ? <EmptyState message="Loading audit logs..." /> : null}
        {error ? <EmptyState message={error} /> : null}
        {!loading && !error && logs.length === 0 ? <EmptyState message="No audit logs recorded yet" /> : null}
        {!loading && !error && logs.length > 0 && visibleLogs.length === 0 ? <EmptyState message="No audit logs match your search" /> : null}

        {!loading && !error && visibleLogs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse">
              <thead>
                <tr className="bg-slate-50 text-left text-xs uppercase tracking-widest text-slate-600">
                  <th className="p-5">Activity</th>
                  <th className="p-5">Actor</th>
                  <th className="p-5">Action</th>
                  <th className="p-5">Target</th>
                  <th className="p-5">IP</th>
                  <th className="p-5">Time</th>
                </tr>
              </thead>
              <tbody>
                {visibleLogs.map((log) => (
                  <tr className="border-t border-slate-100 align-top" key={log.id}>
                    <td className="p-5">
                      <div className="flex gap-3">
                        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border-2 border-slate-200 text-soms-blue">
                          <Bell className="size-4" />
                        </span>
                        <div>
                          <strong className="block text-sm text-slate-950">{log.message}</strong>
                          <span className="mt-1 block max-w-xl break-words text-xs text-slate-500">{friendlyDetails(log.details)}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-5">
                      <strong className="block text-sm text-slate-950">{log.actorName || 'System'}</strong>
                      <span className="mt-1 block text-xs text-slate-500">{log.actorEmail || 'N/A'}</span>
                    </td>
                    <td className="p-5">
                      <Badge className={cn('capitalize', actionTone(log.action))}>{log.action.replaceAll('_', ' ')}</Badge>
                    </td>
                    <td className="p-5">
                      <strong className="block text-sm capitalize text-slate-950">{log.entityType || 'N/A'}</strong>
                      <span className="mt-1 block max-w-36 truncate text-xs text-slate-500">{log.entityId || 'N/A'}</span>
                    </td>
                    <td className="p-5 text-sm text-slate-600">{log.ipAddress || 'N/A'}</td>
                    <td className="p-5">
                      <strong className="block text-sm text-slate-950">{log.timeAgo}</strong>
                      <span className="mt-1 block text-xs text-slate-500">{formatDateTime(log.createdAt)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Card>
    </div>
  )
}

function actionTone(action: string) {
  if (action === 'delete') {
    return 'bg-red-100 text-red-700'
  }
  if (action === 'create' || action === 'login') {
    return 'bg-emerald-100 text-emerald-700'
  }
  if (action === 'attendance_update') {
    return 'bg-blue-100 text-blue-700'
  }
  return 'bg-amber-100 text-amber-700'
}

function friendlyDetails(details?: string) {
  if (!details) {
    return 'No additional details'
  }
  try {
    const parsed = JSON.parse(details) as { name?: string }
    return parsed.name ? `Reference: ${parsed.name}` : details
  } catch {
    return details
  }
}

function formatDateTime(value?: string) {
  if (!value) {
    return 'N/A'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
}
