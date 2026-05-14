import { CheckCircle2, Clock3, Plus, RefreshCw, Send, X } from 'lucide-react'
import { type FormEvent, type ReactNode, useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../app/auth/authContext'
import { OrganizationCard } from '../../entities/organization/OrganizationCard'
import type { MembershipRequest, Organization, OrganizationDiscoveryItem } from '../../entities/soms/types'
import { apiClient } from '../../lib/apiClient'
import { backendAssetUrl } from '../../lib/apiClient'
import { truncate } from '../../lib/format'
import { Badge } from '../../shared/ui/Badge'
import { Button } from '../../shared/ui/Button'
import { Card } from '../../shared/ui/Card'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Modal } from '../../shared/ui/Modal'
import { PageHeader } from '../../shared/ui/PageHeader'
import { OrganizationFormModal } from './OrganizationFormModal'

type OrganizationTab = 'mine' | 'discover'

export function OrganizationsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [discoverableOrganizations, setDiscoverableOrganizations] = useState<OrganizationDiscoveryItem[]>([])
  const [activeTab, setActiveTab] = useState<OrganizationTab>('mine')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [joinTarget, setJoinTarget] = useState<OrganizationDiscoveryItem | null>(null)

  const loadOrganizations = useCallback(async () => {
    if (!user) {
      return
    }
    setLoading(true)
    setError(null)
    try {
      if (user.role === 'ADMIN') {
        setOrganizations(await apiClient<Organization[]>('/admin/organizations'))
        setDiscoverableOrganizations([])
      } else {
        const [nextOrganizations, nextDiscoverableOrganizations] = await Promise.all([
          apiClient<Organization[]>('/member/organizations'),
          apiClient<OrganizationDiscoveryItem[]>('/member/organizations/discover'),
        ])
        setOrganizations(nextOrganizations)
        setDiscoverableOrganizations(nextDiscoverableOrganizations)
      }
    } catch {
      setError('Unable to load organizations right now.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void loadOrganizations()
  }, [loadOrganizations])

  if (!user) {
    return null
  }

  async function addOrganization(formData: FormData) {
    const created = await apiClient<Organization>('/admin/organizations', {
      method: 'POST',
      body: formData,
    })
    setOrganizations((current) => [created, ...current])
    setModalOpen(false)
    navigate(`/admin/organizations/${created.id}`)
  }

  async function submitJoinRequest(organizationId: string, message: string) {
    const request = await apiClient<MembershipRequest>(`/member/organizations/${organizationId}/join-requests`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    })
    setDiscoverableOrganizations((current) =>
      current.map((item) =>
        item.organization.id === request.organization.id ? { ...item, membershipStatus: request.status } : item,
      ),
    )
    setJoinTarget(null)
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title={user.role === 'ADMIN' ? 'Organization Registry' : 'My Organizations'}
        subtitle={
          user.role === 'ADMIN'
            ? 'Centralized hub for managing all student organizations and their activities.'
            : 'View and manage your organization memberships and activities.'
        }
        actions={
          <>
            {user.role === 'ADMIN' ? (
              <Button onClick={() => setModalOpen(true)} type="button">
                <Plus className="size-4" />
                Register Organization
              </Button>
            ) : null}
            <Button onClick={loadOrganizations} type="button" variant="success">
              <RefreshCw className="size-4" />
              Refresh
            </Button>
          </>
        }
      />
      {user.role === 'MEMBER' ? (
        <div className="flex w-fit rounded-lg border border-soms-border bg-white p-1 shadow-sm shadow-slate-950/10">
          <TabButton active={activeTab === 'mine'} onClick={() => setActiveTab('mine')}>
            My Organizations
          </TabButton>
          <TabButton active={activeTab === 'discover'} onClick={() => setActiveTab('discover')}>
            Discover
          </TabButton>
        </div>
      ) : null}
      {loading ? <EmptyState message="Loading organizations..." /> : null}
      {error ? <EmptyState message={error} /> : null}
      {!loading && !error && activeTab === 'mine' && organizations.length === 0 ? (
        <EmptyState message={user.role === 'ADMIN' ? 'No organizations registered yet' : 'You are not a member of any organizations yet'} />
      ) : null}
      {!loading && !error && activeTab === 'mine' && organizations.length > 0 ? (
        <section className="grid grid-cols-3 gap-6 max-xl:grid-cols-2 max-lg:grid-cols-1">
          {organizations.map((organization) => (
            <OrganizationCard
              key={organization.id}
              organization={organization}
              onOpen={() => navigate(`/${user.role === 'ADMIN' ? 'admin' : 'member'}/organizations/${organization.id}`)}
            />
          ))}
        </section>
      ) : null}
      {!loading && !error && user.role === 'MEMBER' && activeTab === 'discover' && discoverableOrganizations.length === 0 ? (
        <EmptyState message="No organizations available to join" />
      ) : null}
      {!loading && !error && user.role === 'MEMBER' && activeTab === 'discover' && discoverableOrganizations.length > 0 ? (
        <section className="grid grid-cols-3 gap-6 max-xl:grid-cols-2 max-lg:grid-cols-1">
          {discoverableOrganizations.map((item) => (
            <DiscoveryCard
              item={item}
              key={item.organization.id}
              onJoin={() => setJoinTarget(item)}
            />
          ))}
        </section>
      ) : null}
      {modalOpen ? <OrganizationFormModal onClose={() => setModalOpen(false)} onSubmit={addOrganization} /> : null}
      {joinTarget ? (
        <JoinRequestModal
          item={joinTarget}
          onClose={() => setJoinTarget(null)}
          onSubmit={(message) => submitJoinRequest(joinTarget.organization.id, message)}
        />
      ) : null}
    </div>
  )
}

function TabButton({ active, children, onClick }: { active: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button
      className={`min-h-10 rounded-md px-4 text-sm font-bold transition ${active ? 'bg-soms-blue text-white' : 'text-slate-700 hover:bg-soms-soft'}`}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  )
}

function DiscoveryCard({
  item,
  onJoin,
}: {
  item: OrganizationDiscoveryItem
  onJoin: () => void
}) {
  const { organization } = item
  const pending = item.membershipStatus === 'pending'
  const rejected = item.membershipStatus === 'rejected'

  return (
    <Card className="grid min-h-80 gap-4 p-6">
      <div className="flex items-start gap-3">
        <img className="size-14 rounded-full object-cover" alt="" src={backendAssetUrl(organization.logoUrl)} />
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-soms-blue-dark">{truncate(organization.name, 42)}</h3>
          <strong className="mt-1 block text-sm font-bold text-soms-blue">{organization.abbreviation}</strong>
        </div>
        <Badge className="ml-auto">{organization.category}</Badge>
      </div>
      <p className="min-h-20 text-sm leading-6 text-slate-700">{organization.description}</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={onJoin} type="button" variant={rejected ? 'success' : 'primary'}>
          {pending ? <Clock3 className="size-4" /> : rejected ? <RefreshCw className="size-4" /> : <Send className="size-4" />}
          {pending ? 'Pending' : rejected ? 'Request Again' : 'Join'}
        </Button>
      </div>
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
        {pending ? (
          <>
            <Clock3 className="size-4 text-amber-600" />
            Awaiting admin approval
          </>
        ) : rejected ? (
          <>
            <X className="size-4 text-red-600" />
            Previous request rejected
          </>
        ) : (
          <>
            <CheckCircle2 className="size-4 text-emerald-600" />
            Open for requests
          </>
        )}
      </div>
    </Card>
  )
}

function JoinRequestModal({
  item,
  onClose,
  onSubmit,
}: {
  item: OrganizationDiscoveryItem
  onClose: () => void
  onSubmit: (message: string) => Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const rejected = item.membershipStatus === 'rejected'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setSaving(true)
    try {
      await onSubmit(String(data.get('message') ?? ''))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      onClose={onClose}
      subtitle={rejected ? 'Send a new request for this organization' : 'Tell the organization why you want to join'}
      title={rejected ? 'Request Again' : 'Join Organization'}
    >
      <form className="grid gap-5 p-6" onSubmit={submit}>
        <div className="flex items-center gap-3 rounded-xl bg-soms-soft p-4">
          <img className="size-12 rounded-full object-cover" alt="" src={backendAssetUrl(item.organization.logoUrl)} />
          <div>
            <strong className="text-soms-blue-dark">{item.organization.name}</strong>
            <p className="text-sm text-slate-600">{item.organization.abbreviation}</p>
          </div>
        </div>
        <label className="grid gap-2 text-sm font-bold text-slate-700">
          Message
          <textarea
            className="min-h-32 rounded-xl border border-soms-border bg-white p-4 font-normal"
            name="message"
            placeholder="Optional: share your reason for joining..."
          />
        </label>
        <div className="flex justify-end gap-3">
          <Button onClick={onClose} type="button" variant="soft">
            Cancel
          </Button>
          <Button disabled={saving} type="submit">
            <Send className="size-4" />
            {saving ? 'Sending...' : 'Submit Request'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
