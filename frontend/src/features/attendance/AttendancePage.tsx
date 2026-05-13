import { BarChart3, RefreshCw } from 'lucide-react'
import { useAuth } from '../../app/auth/authContext'
import { attendanceRankings, organizations } from '../../data/demoData'
import { Badge } from '../../shared/ui/Badge'
import { Button } from '../../shared/ui/Button'
import { Card } from '../../shared/ui/Card'
import { Metric } from '../../shared/ui/Metric'
import { PageHeader } from '../../shared/ui/PageHeader'

export function AttendancePage() {
  const { user } = useAuth()

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Attendance & Analytics"
        subtitle="Track organization attendance and member participation"
        actions={<Button variant="soft"><RefreshCw className="size-4" /> Refresh</Button>}
      />
      <h2 className="flex items-center gap-3 px-4 text-xl font-bold text-slate-950">
        <BarChart3 className="size-5" strokeWidth={2} />
        Organization Activity Rankings
      </h2>
      <section className="grid grid-cols-3 gap-5 max-xl:grid-cols-2 max-lg:grid-cols-1">
        {attendanceRankings.map((ranking, index) => (
          <Card className="relative min-h-64 p-5" key={ranking.organization.id}>
            <span className="absolute right-5 top-5 grid size-7 place-items-center rounded-full bg-amber-100 font-bold text-amber-700">
              #{index + 1}
            </span>
            <div className="flex items-center gap-3">
              <img className="size-13 rounded-full object-cover" alt="" src={ranking.organization.logoUrl} />
              <div className="min-w-0">
                <h3 className="truncate font-semibold text-slate-950">{ranking.organization.name}</h3>
                <p className="text-sm text-slate-700">{ranking.organization.abbreviation}</p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-between text-sm">
              <span>Attendance Rate</span>
              <strong className="text-red-600">{ranking.attendanceRate}%</strong>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-soms-soft">
              <span className="block h-full bg-red-500" style={{ width: `${ranking.attendanceRate}%` }} />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Metric label="Active Members" value={ranking.organization.activeMembers} />
              <Metric label="Total Events" value={ranking.totalEvents} />
              <Metric label="Unique Attendees" value={ranking.uniqueAttendees} />
              <Metric label="Avg/Event" value={ranking.averagePerEvent} />
            </div>
          </Card>
        ))}
      </section>
      {user?.role === 'ADMIN' ? (
        <Card className="overflow-hidden">
          <div className="flex min-h-28 items-center gap-4 bg-soms-blue p-6 text-white">
            <img className="size-16 rounded-full object-cover" alt="" src={organizations[4].logoUrl} />
            <div>
              <h2 className="text-2xl font-bold">Creative Student Society</h2>
              <p>Event Attendance Details</p>
            </div>
          </div>
          <table className="w-full border-collapse">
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
              <tr>
                <td className="p-5 font-semibold">Kiro Nexus: AI Generation</td>
                <td className="p-5">May 1, 2026</td>
                <td className="p-5"><Badge>Upcoming</Badge></td>
                <td className="p-5">1 / 50</td>
                <td className="p-5">1</td>
                <td className="p-5 font-bold text-emerald-600">100%</td>
              </tr>
            </tbody>
          </table>
        </Card>
      ) : null}
    </div>
  )
}
