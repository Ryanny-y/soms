import { Bell, Building2, CalendarDays, Megaphone, Trophy, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../../app/auth/authContext'
import { EventMini } from '../../entities/event/EventMini'
import { OrganizationMini } from '../../entities/organization/OrganizationMini'
import type { DashboardData } from '../../entities/soms/types'
import { apiClient } from '../../lib/apiClient'
import { ActivityFeed } from '../../shared/components/ActivityFeed'
import { Panel } from '../../shared/components/Panel'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Hero } from './components/Hero'
import { StatCard } from './components/StatCard'

export function DashboardPage() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) {
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    const dashboardPath = user.role === 'ADMIN' ? '/admin/dashboard' : '/member/dashboard'
    apiClient<DashboardData>(dashboardPath)
      .then((data) => {
        if (!cancelled) {
          setDashboard(data)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load dashboard data right now.')
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [user])

  if (!user) {
    return null
  }

  if (loading) {
    return (
      <div className="grid gap-6">
        <Hero user={user} />
        <EmptyState message="Loading dashboard data..." />
      </div>
    )
  }

  if (error || !dashboard) {
    return (
      <div className="grid gap-6">
        <Hero user={user} />
        <EmptyState message={error ?? 'No dashboard data available.'} />
      </div>
    )
  }

  return (
    <div className="grid gap-6">
      <Hero user={user} />
      <section className="grid grid-cols-4 gap-4 max-xl:grid-cols-2 max-sm:grid-cols-1">
        <StatCard icon={Building2} label="Organizations" tone="bg-blue-100 text-blue-600" value={dashboard.summary.organizations} />
        <StatCard icon={CalendarDays} label="Total Events" tone="bg-purple-100 text-purple-600" value={dashboard.summary.totalEvents} />
        <StatCard icon={Users} label="Active Members" tone="bg-emerald-100 text-emerald-600" value={dashboard.summary.activeMembers} />
        <StatCard icon={Megaphone} label="Ongoing Events" tone="bg-orange-100 text-orange-600" value={dashboard.summary.ongoingEvents} />
      </section>
      <section className="grid grid-cols-[1.2fr_1.5fr_0.9fr] gap-6 max-xl:grid-cols-2 max-lg:grid-cols-1">
        <Panel icon={Trophy} title="Top Organizations">
          <div className="mt-4 grid gap-4">
            {dashboard.topOrganizations.map((organization, index) => (
              <OrganizationMini key={organization.id} organization={organization} rank={index + 1} />
            ))}
          </div>
        </Panel>
        <Panel icon={CalendarDays} title="Upcoming Events">
          <div className="mt-4 grid gap-4">
            {dashboard.upcomingEvents.map((event) => (
              <EventMini event={event} key={event.id} />
            ))}
          </div>
        </Panel>
        <Panel icon={Bell} title="Activity Feed">
          <ActivityFeed activities={dashboard.activity} />
        </Panel>
      </section>
    </div>
  )
}
