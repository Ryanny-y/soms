import { Bell } from 'lucide-react'
import { useAuth } from '../../app/auth/authContext'
import { activities } from '../../data/demoData'
import { ActivityFeed } from '../../shared/components/ActivityFeed'
import { Panel } from '../../shared/components/Panel'
import { PageHeader } from '../../shared/ui/PageHeader'

export function AuditPage() {
  const { user } = useAuth()

  return (
    <div className="grid gap-6">
      <PageHeader
        title={user?.role === 'ADMIN' ? 'Audit Logs' : 'My Activity'}
        subtitle="Review recent system activity and account events."
      />
      <Panel icon={Bell} title="Recent Activity">
        <ActivityFeed activities={activities} />
      </Panel>
    </div>
  )
}
