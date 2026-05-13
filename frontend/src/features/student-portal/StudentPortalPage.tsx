import type { ComponentType } from 'react'
import { ArrowRight, BarChart3, Building2, CalendarDays, History, IdCard, Link, School } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../app/auth/authContext'
import { events, memberOrganizationIds, organizations } from '../../data/demoData'
import { OrganizationMini } from '../../entities/organization/OrganizationMini'
import { initials } from '../../lib/format'
import { Panel } from '../../shared/components/Panel'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Metric } from '../../shared/ui/Metric'

export function StudentPortalPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  if (!user) {
    return null
  }

  const myOrganizations = organizations.filter((organization) => memberOrganizationIds.includes(organization.id))
  const upcomingEvents = events.filter((event) => event.status === 'UPCOMING' && memberOrganizationIds.includes(event.organizationId))

  return (
    <div className="grid gap-6">
      <section className="flex min-h-32 items-center gap-5 rounded-xl bg-gradient-to-r from-soms-blue to-soms-blue-dark p-6 text-white max-md:flex-col max-md:items-start">
        <div className="relative grid size-20 place-items-center rounded-xl bg-white/15 text-4xl font-bold shadow-inner shadow-white/20">
          {initials(user.fullName).slice(0, 1)}
          <span className="absolute -bottom-2 -right-2 rounded-full bg-teal-700 px-3 py-1 text-[9px] font-bold uppercase">Active</span>
        </div>
        <div>
          <h1 className="text-3xl font-bold">{user.fullName}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-white/90">
            <span className="inline-flex items-center gap-1.5"><IdCard className="size-4" /> {user.studentId}</span>
            <span className="inline-flex items-center gap-1.5"><School className="size-4" /> {user.program}</span>
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" /> Year {user.yearLevel}</span>
          </p>
        </div>
        <div className="ml-auto grid grid-cols-2 gap-3 max-md:ml-0">
          <Metric label="Organizations" value={myOrganizations.length} />
          <Metric label="Events" value={upcomingEvents.length} />
        </div>
      </section>

      <section className="grid grid-cols-[1.35fr_1.15fr_0.85fr] gap-6 max-xl:grid-cols-2 max-lg:grid-cols-1">
        <Panel
          action={
            <button className="inline-flex items-center gap-2 font-bold text-soms-blue" onClick={() => navigate('/member/organizations')} type="button">
              View All <ArrowRight className="size-4" />
            </button>
          }
          icon={Building2}
          title="My Organizations"
        >
          <div className="mt-4 grid gap-4">
            {myOrganizations.map((organization) => (
              <OrganizationMini key={organization.id} organization={organization} roleLabel="Member" />
            ))}
          </div>
        </Panel>

        <Panel icon={CalendarDays} title="Upcoming Events">
          <EmptyState hint="Check back later" message="No upcoming events" />
        </Panel>

        <div className="grid gap-6">
          <Panel icon={History} title="Recent Activity">
            <EmptyState message="No recent activity" />
          </Panel>
          <section className="rounded-xl bg-slate-900 p-6 text-white">
            <h3 className="flex items-center gap-2 font-bold">
              <Link className="size-4" />
              Quick Links
            </h3>
            <div className="mt-4 grid gap-3">
              <QuickLink icon={Building2} label="Organizations" to="/member/organizations" />
              <QuickLink icon={CalendarDays} label="Events" to="/member/events" />
              <QuickLink icon={BarChart3} label="Analytics" to="/member/attendance" />
            </div>
          </section>
        </div>
      </section>
    </div>
  )
}

function QuickLink({ icon: Icon, label, to }: { icon: ComponentType<{ className?: string }>; label: string; to: string }) {
  const navigate = useNavigate()

  return (
    <button className="flex min-h-11 items-center gap-3 rounded-lg bg-slate-700 px-4 text-left font-bold" onClick={() => navigate(to)} type="button">
      <Icon className="size-5" />
      {label}
    </button>
  )
}
