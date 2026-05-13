import { Bell, Building2, CalendarDays, Megaphone, Trophy, Users } from 'lucide-react'
import { useAuth } from '../../app/auth/authContext'
import { events, organizations } from '../../data/demoData'
import { EventMini } from '../../entities/event/EventMini'
import { OrganizationMini } from '../../entities/organization/OrganizationMini'
import { ActivityFeed } from '../../shared/components/ActivityFeed'
import { Panel } from '../../shared/components/Panel'
import { Hero } from './components/Hero'
import { StatCard } from './components/StatCard'

export function DashboardPage() {
  const { user } = useAuth()

  if (!user) {
    return null
  }

  const topOrganizations = [...organizations].sort((a, b) => b.activeMembers - a.activeMembers).slice(0, 3)
  const upcomingEvents = events.filter((event) => event.status === 'UPCOMING')

  return (
    <div className="grid gap-6">
      <Hero user={user} />
      <section className="grid grid-cols-4 gap-4 max-xl:grid-cols-2 max-sm:grid-cols-1">
        <StatCard icon={Building2} label="Organizations" tone="bg-blue-100 text-blue-600" value={organizations.length} />
        <StatCard icon={CalendarDays} label="Total Events" tone="bg-purple-100 text-purple-600" value={events.length} />
        <StatCard icon={Users} label="Active Members" tone="bg-emerald-100 text-emerald-600" value={user.role === 'ADMIN' ? 50 : 37} />
        <StatCard icon={Megaphone} label="Ongoing Events" tone="bg-orange-100 text-orange-600" value={0} />
      </section>
      <section className="grid grid-cols-[1.2fr_1.5fr_0.9fr] gap-6 max-xl:grid-cols-2 max-lg:grid-cols-1">
        <Panel icon={Trophy} title="Top Organizations">
          <div className="mt-4 grid gap-4">
            {topOrganizations.map((organization, index) => (
              <OrganizationMini key={organization.id} organization={organization} rank={index + 1} />
            ))}
          </div>
        </Panel>
        <Panel icon={CalendarDays} title="Upcoming Events">
          <div className="mt-4 grid gap-4">
            {upcomingEvents.map((event) => (
              <EventMini event={event} key={event.id} />
            ))}
          </div>
        </Panel>
        <Panel icon={Bell} title="Activity Feed">
          <ActivityFeed />
        </Panel>
      </section>
    </div>
  )
}
