import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock3,
  Edit,
  FileText,
  Flag,
  Mail,
  RefreshCw,
  Save,
  Settings,
  Trash2,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { useAuth } from '../../app/auth/authContext'
import { EventCard } from '../../entities/event/EventCard'
import type { EventItem, MembershipRequest, Organization, UserSummary } from '../../entities/soms/types'
import { apiClient, backendAssetUrl } from '../../lib/apiClient'
import { cn } from '../../shared/lib/cn'
import { Badge } from '../../shared/ui/Badge'
import { Button } from '../../shared/ui/Button'
import { Card } from '../../shared/ui/Card'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Metric } from '../../shared/ui/Metric'
import { PageHeader } from '../../shared/ui/PageHeader'
import { EventDetailsModal } from '../events/EventDetailsModal'
import { EventFormModal } from '../events/EventFormModal'
import { OrganizationFormModal } from './OrganizationFormModal'

type TabKey = 'information' | 'analytics' | 'members' | 'events' | 'settings'

const tabs: Array<{ key: TabKey; label: string; icon: LucideIcon }> = [
  { key: 'information', label: 'Information', icon: FileText },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'members', label: 'Members', icon: Users },
  { key: 'events', label: 'Events', icon: CalendarDays },
  { key: 'settings', label: 'Settings', icon: Settings },
]

export function OrganizationDetailsPage() {
  const { user } = useAuth()
  const { id } = useParams()
  const navigate = useNavigate()
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [activeTab, setActiveTab] = useState<TabKey>('information')
  const [loading, setLoading] = useState(true)
  const [requestsLoading, setRequestsLoading] = useState(false)
  const [membersLoading, setMembersLoading] = useState(false)
  const [eventsLoading, setEventsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [requestsError, setRequestsError] = useState<string | null>(null)
  const [membersError, setMembersError] = useState<string | null>(null)
  const [eventsError, setEventsError] = useState<string | null>(null)
  const [membershipRequests, setMembershipRequests] = useState<MembershipRequest[]>([])
  const [activeMembers, setActiveMembers] = useState<UserSummary[]>([])
  const [events, setEvents] = useState<EventItem[]>([])
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null)
  const [eventFormOpen, setEventFormOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)

  const loadOrganization = useCallback(async () => {
    if (!id || !user) {
      return
    }
    setLoading(true)
    setError(null)
    try {
      const basePath = user.role === 'ADMIN' ? '/admin' : '/member'
      setOrganization(await apiClient<Organization>(`${basePath}/organizations/${id}`))
    } catch {
      setError('Unable to load this organization.')
    } finally {
      setLoading(false)
    }
  }, [id, user])

  useEffect(() => {
    void loadOrganization()
  }, [loadOrganization])

  const loadMembershipRequests = useCallback(async () => {
    if (!id || user?.role !== 'ADMIN') {
      return
    }
    setRequestsLoading(true)
    setRequestsError(null)
    try {
      setMembershipRequests(await apiClient<MembershipRequest[]>(`/admin/organizations/${id}/membership-requests?status=pending`))
    } catch {
      setRequestsError('Unable to load membership requests.')
    } finally {
      setRequestsLoading(false)
    }
  }, [id, user])

  useEffect(() => {
    void loadMembershipRequests()
  }, [loadMembershipRequests])

  const loadActiveMembers = useCallback(async () => {
    if (!id || user?.role !== 'ADMIN') {
      return
    }
    setMembersLoading(true)
    setMembersError(null)
    try {
      setActiveMembers(await apiClient<UserSummary[]>(`/admin/organizations/${id}/members`))
    } catch {
      setMembersError('Unable to load active members.')
    } finally {
      setMembersLoading(false)
    }
  }, [id, user])

  useEffect(() => {
    void loadActiveMembers()
  }, [loadActiveMembers])

  const loadOrganizationEvents = useCallback(async () => {
    if (!id || !user) {
      return
    }
    setEventsLoading(true)
    setEventsError(null)
    try {
      const basePath = user.role === 'ADMIN' ? '/admin' : '/member'
      const nextEvents = await apiClient<EventItem[]>(`${basePath}/events`)
      setEvents(nextEvents.filter((event) => event.organizationId === id).sort(sortEvents))
    } catch {
      setEventsError('Unable to load organization events.')
    } finally {
      setEventsLoading(false)
    }
  }, [id, user])

  useEffect(() => {
    void loadOrganizationEvents()
  }, [loadOrganizationEvents])

  const inactiveMembers = useMemo(() => {
    if (!organization) {
      return 0
    }
    return Math.max(organization.totalMembers - organization.activeMembers, 0)
  }, [organization])

  if (!user) {
    return null
  }

  const visibleTabs = user.role === 'ADMIN' ? tabs : tabs.filter((tab) => tab.key !== 'settings')
  const organizationsPath = `/${user.role === 'ADMIN' ? 'admin' : 'member'}/organizations`

  async function updateOrganization(nextOrganization: Organization) {
    if (!organization) {
      return
    }
    const updated = await apiClient<Organization>(`/admin/organizations/${organization.id}`, {
      method: 'PUT',
      body: JSON.stringify(nextOrganization),
    })
    setOrganization(updated)
    setEditOpen(false)
  }

  async function updateOrganizationFromForm(formData: FormData) {
    if (!organization) {
      return
    }
    const updated = await apiClient<Organization>(`/admin/organizations/${organization.id}`, {
      method: 'PUT',
      body: formData,
    })
    setOrganization(updated)
    setEditOpen(false)
  }

  async function deleteOrganization() {
    if (!organization) {
      return
    }
    const confirmed = window.confirm(`Delete ${organization.name}?`)
    if (!confirmed) {
      return
    }
    await apiClient(`/admin/organizations/${organization.id}`, { method: 'DELETE' })
    navigate('/admin/organizations')
  }

  async function reviewMembershipRequest(requestId: string, action: 'approve' | 'reject') {
    if (!organization) {
      return
    }
    await apiClient<MembershipRequest>(`/admin/organizations/${organization.id}/membership-requests/${requestId}/${action}`, {
      method: 'POST',
      body: JSON.stringify({ note: '' }),
    })
    setMembershipRequests((current) => current.filter((request) => request.id !== requestId))
    await loadOrganization()
    await loadActiveMembers()
  }

  async function removeActiveMember(member: UserSummary) {
    if (!organization) {
      return
    }
    const confirmed = window.confirm(`Remove ${member.fullName} from ${organization.name}?`)
    if (!confirmed) {
      return
    }
    await apiClient(`/admin/organizations/${organization.id}/members/${member.id}`, { method: 'DELETE' })
    setActiveMembers((current) => current.filter((currentMember) => currentMember.id !== member.id))
    await loadOrganization()
  }

  async function createOrganizationEvent(formData: FormData) {
    if (!organization) {
      return
    }
    formData.set('organizationId', organization.id)
    const created = await apiClient<EventItem>('/admin/events', {
      method: 'POST',
      body: normalizeEventForm(formData),
    })
    setEvents((current) => [...current, created].sort(sortEvents))
    setEventFormOpen(false)
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title={organization?.name ?? 'Organization'}
        subtitle="Manage organization profile, track membership, and monitor engagement metrics."
        actions={
          <>
            <Button onClick={() => navigate(organizationsPath)} type="button">
              <ArrowLeft className="size-4" />
              Back to List
            </Button>
            <Button onClick={loadOrganization} type="button" variant="success">
              <RefreshCw className="size-4" />
              Refresh
            </Button>
          </>
        }
      />
      {loading ? <EmptyState message="Loading organization..." /> : null}
      {error ? <EmptyState message={error} /> : null}
      {!loading && !error && organization ? (
        <>
          <Card className="flex items-center justify-between gap-4 p-6 max-sm:flex-col max-sm:items-start">
            <div className="flex min-w-0 items-center gap-4">
              <img className="size-16 rounded-full object-cover" alt="" src={backendAssetUrl(organization.logoUrl)} />
              <div className="min-w-0">
                <h2 className="truncate text-2xl font-bold text-soms-blue-dark">{organization.name}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-bold text-soms-blue">{organization.abbreviation}</strong>
                  <span className="text-slate-400">•</span>
                  <Badge>{organization.category}</Badge>
                </div>
              </div>
            </div>
            {user.role === 'ADMIN' ? (
              <Button onClick={() => setEditOpen(true)} type="button">
                <Edit className="size-4" />
                Edit
              </Button>
            ) : null}
          </Card>

          <div className="px-4 text-slate-900">
            <p>
              Welcome back, <strong className="text-soms-blue-dark">{user.fullName.split(' ')[0]}</strong>. You are viewing this organization.
            </p>
            <p className="mt-1 text-sm">Permissions: {user.role === 'ADMIN' ? 'All permissions (Admin)' : 'Member access'}</p>
          </div>

          <Card className="overflow-hidden">
            <div className="grid grid-cols-5 bg-soms-blue text-white max-lg:grid-cols-2 max-sm:grid-cols-1">
              {visibleTabs.map(({ key, label, icon: Icon }) => (
                <button
                  className={cn(
                    'flex min-h-14 items-center justify-center gap-2 px-4 text-sm font-bold transition hover:bg-soms-blue-dark',
                    activeTab === key && 'bg-soms-blue-dark',
                  )}
                  key={key}
                  onClick={() => setActiveTab(key)}
                  type="button"
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              ))}
            </div>

            <div className="p-6">
              {activeTab === 'information' ? <InformationTab organization={organization} /> : null}
              {activeTab === 'analytics' ? <AnalyticsTab activeMembers={organization.activeMembers} inactiveMembers={inactiveMembers} totalMembers={organization.totalMembers} /> : null}
              {activeTab === 'members' ? (
                <MembersTab
                  isAdmin={user.role === 'ADMIN'}
                  activeMembers={activeMembers}
                  membersError={membersError}
                  membersLoading={membersLoading}
                  loading={requestsLoading}
                  onApprove={(requestId) => reviewMembershipRequest(requestId, 'approve')}
                  onRemoveMember={removeActiveMember}
                  onReject={(requestId) => reviewMembershipRequest(requestId, 'reject')}
                  requests={membershipRequests}
                  requestsError={requestsError}
                />
              ) : null}
              {activeTab === 'events' ? (
                <EventsTab
                  error={eventsError}
                  events={events}
                  isAdmin={user.role === 'ADMIN'}
                  loading={eventsLoading}
                  onCreate={() => setEventFormOpen(true)}
                  onOpen={setSelectedEvent}
                  onRefresh={loadOrganizationEvents}
                />
              ) : null}
              {user.role === 'ADMIN' && activeTab === 'settings' ? (
                <SettingsTab organization={organization} onDelete={deleteOrganization} onSubmit={updateOrganization} />
              ) : null}
            </div>
          </Card>

          {editOpen ? (
            <OrganizationFormModal
              initialOrganization={organization}
              onClose={() => setEditOpen(false)}
              onSubmit={updateOrganizationFromForm}
            />
          ) : null}
          {selectedEvent ? <EventDetailsModal event={selectedEvent} onClose={() => setSelectedEvent(null)} /> : null}
          {eventFormOpen ? (
            <EventFormModal
              organizations={[organization]}
              onClose={() => setEventFormOpen(false)}
              onSubmit={createOrganizationEvent}
            />
          ) : null}
        </>
      ) : null}
    </div>
  )
}

function InformationTab({ organization }: { organization: Organization }) {
  return (
    <div className="grid gap-7">
      <SectionTitle icon={BarChart3} title="Quick Stats" />
      <div className="grid grid-cols-4 gap-4 max-xl:grid-cols-2 max-sm:grid-cols-1">
        <Metric label="Total Members" value={organization.totalMembers} />
        <Metric label="Active" value={organization.activeMembers} />
        <Metric label="Program" value={organization.academicProgram || 'N/A'} />
        <Metric label="Category" value={organization.category || 'N/A'} />
      </div>

      <Divider />
      <SectionTitle icon={FileText} title="About Organization" />
      <p className="text-sm leading-6 text-slate-700">{organization.description || 'No organization description provided yet.'}</p>

      <Divider />
      <SectionTitle icon={Flag} title="Mission & Vision" />
      <div className="grid grid-cols-2 gap-10 max-lg:grid-cols-1">
        <TextBlock label="Mission" value={organization.mission || 'No mission statement provided yet.'} />
        <TextBlock label="Vision" value={organization.vision || 'No vision statement provided yet.'} />
      </div>

      <Divider />
      <SectionTitle icon={User} title="Faculty Adviser" />
      <div className="flex items-center gap-4 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
        <span className="grid size-11 place-items-center rounded-full bg-blue-600 text-white">
          <User className="size-5" />
        </span>
        <div>
          <strong className="text-soms-blue-dark">{organization.facultyAdviser || 'No faculty adviser assigned'}</strong>
          {organization.facultyContact ? (
            <p className="mt-1 flex items-center gap-2 text-xs text-soms-blue">
              <Mail className="size-3.5" />
              {organization.facultyContact}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function AnalyticsTab({
  activeMembers,
  inactiveMembers,
  totalMembers,
}: {
  activeMembers: number
  inactiveMembers: number
  totalMembers: number
}) {
  const activeRate = totalMembers === 0 ? 0 : Math.round((activeMembers / totalMembers) * 100)
  const inactiveRate = totalMembers === 0 ? 0 : 100 - activeRate

  return (
    <div className="grid gap-6">
      <section className="rounded-xl bg-soms-soft p-6">
        <SectionTitle icon={Users} title="Membership Distribution" />
        <Progress label="Active Members" percent={activeRate} value={activeMembers} />
        <Progress label="Inactive Members" percent={inactiveRate} value={inactiveMembers} muted />
      </section>
      <section className="grid min-h-44 place-items-center rounded-xl bg-soms-soft text-slate-700">
        <div className="text-center">
          <BarChart3 className="mx-auto size-5 text-slate-500" />
          <p className="mt-4">More analytics coming soon</p>
        </div>
      </section>
    </div>
  )
}

function MembersTab({
  activeMembers,
  isAdmin,
  membersError,
  membersLoading,
  loading,
  onApprove,
  onRemoveMember,
  onReject,
  requests,
  requestsError,
}: {
  activeMembers: UserSummary[]
  isAdmin: boolean
  membersError: string | null
  membersLoading: boolean
  loading: boolean
  onApprove: (requestId: string) => Promise<void>
  onRemoveMember: (member: UserSummary) => Promise<void>
  onReject: (requestId: string) => Promise<void>
  requests: MembershipRequest[]
  requestsError: string | null
}) {
  const [reviewingId, setReviewingId] = useState<string | null>(null)
  const [removingId, setRemovingId] = useState<string | null>(null)

  async function review(requestId: string, action: 'approve' | 'reject') {
    setReviewingId(requestId)
    try {
      if (action === 'approve') {
        await onApprove(requestId)
      } else {
        await onReject(requestId)
      }
    } finally {
      setReviewingId(null)
    }
  }

  async function removeMember(member: UserSummary) {
    setRemovingId(member.id)
    try {
      await onRemoveMember(member)
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <div className="grid gap-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <SectionTitle icon={Users} title="Organization Members" />
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin ? 'View active members and review students waiting to join this organization.' : 'Member roster management will connect here once member endpoints are ready.'}
          </p>
        </div>
      </div>
      {!isAdmin ? <EmptyState message="No member roster endpoint connected yet" /> : null}
      {isAdmin ? (
        <section className="grid gap-4">
          <SectionTitle icon={UserCheck} title="Active Members" />
          {membersLoading ? <EmptyState message="Loading active members..." /> : null}
          {membersError ? <EmptyState message={membersError} /> : null}
          {!membersLoading && !membersError && activeMembers.length === 0 ? <EmptyState message="No active members yet" /> : null}
          {!membersLoading && !membersError && activeMembers.length > 0 ? (
            <div className="grid gap-3">
              {activeMembers.map((member) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  onRemove={() => removeMember(member)}
                  removing={removingId === member.id}
                />
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
      {isAdmin ? <Divider /> : null}
      {isAdmin ? (
        <section className="grid gap-4">
          <SectionTitle icon={Clock3} title="Pending Membership Requests" />
          <p className="text-sm text-slate-600">Approve or reject students waiting to join.</p>
        </section>
      ) : null}
      {isAdmin && loading ? <EmptyState message="Loading membership requests..." /> : null}
      {isAdmin && requestsError ? <EmptyState message={requestsError} /> : null}
      {isAdmin && !loading && !requestsError && requests.length === 0 ? <EmptyState message="No pending membership requests" /> : null}
      {isAdmin && !loading && !requestsError && requests.length > 0 ? (
        <div className="grid gap-3">
          {requests.map((request) => (
            <article className="flex items-center justify-between gap-4 rounded-xl border border-soms-border bg-white p-4 max-lg:flex-col max-lg:items-start" key={request.id}>
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-soms-soft text-soms-blue">
                  <UserCheck className="size-5" />
                </span>
                <div className="min-w-0">
                  <strong className="block truncate text-soms-blue-dark">{request.user.fullName}</strong>
                  <p className="text-sm text-slate-600">
                    {request.user.studentId || request.user.email}
                    {request.user.program ? ` | ${request.user.program}` : ''}
                  </p>
                  {request.requestMessage ? <p className="mt-2 text-sm text-slate-700">{request.requestMessage}</p> : null}
                </div>
              </div>
              <div className="flex gap-2">
                <Button disabled={reviewingId === request.id} onClick={() => review(request.id, 'approve')} type="button" variant="success">
                  <Check className="size-4" />
                  Approve
                </Button>
                <Button className="bg-red-600 text-white hover:bg-red-500" disabled={reviewingId === request.id} onClick={() => review(request.id, 'reject')} type="button">
                  <X className="size-4" />
                  Reject
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function MemberRow({
  member,
  onRemove,
  removing,
}: {
  member: UserSummary
  onRemove: () => void
  removing: boolean
}) {
  return (
    <article className="flex items-center justify-between gap-4 rounded-xl border border-soms-border bg-white p-4 max-sm:flex-col max-sm:items-start">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700">
          <UserCheck className="size-5" />
        </span>
        <div className="min-w-0">
          <strong className="block truncate text-soms-blue-dark">{member.fullName}</strong>
          <p className="text-sm text-slate-600">
            {member.studentId || member.email}
            {member.program ? ` | ${member.program}` : ''}
            {member.yearLevel ? ` | Year ${member.yearLevel}` : ''}
          </p>
        </div>
      </div>
      <Button className="bg-red-600 text-white hover:bg-red-500" disabled={removing} onClick={onRemove} type="button">
        <Trash2 className="size-4" />
        {removing ? 'Removing...' : 'Remove'}
      </Button>
    </article>
  )
}

function EventsTab({
  error,
  events,
  isAdmin,
  loading,
  onCreate,
  onOpen,
  onRefresh,
}: {
  error: string | null
  events: EventItem[]
  isAdmin: boolean
  loading: boolean
  onCreate: () => void
  onOpen: (event: EventItem) => void
  onRefresh: () => Promise<void>
}) {
  return (
    <div className="grid gap-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <SectionTitle icon={CalendarDays} title="Organization Events" />
          <p className="mt-1 text-sm text-slate-600">View this organization&apos;s scheduled activities and announcements.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={onRefresh} type="button" variant="success">
            <RefreshCw className="size-4" />
            Refresh
          </Button>
          {isAdmin ? (
            <Button onClick={onCreate} type="button">
              <CalendarPlus className="size-4" />
              Create Event
            </Button>
          ) : null}
        </div>
      </div>
      {loading ? <EmptyState message="Loading organization events..." /> : null}
      {error ? <EmptyState message={error} /> : null}
      {!loading && !error && events.length === 0 ? <EmptyState message="No organization events found" /> : null}
      {!loading && !error && events.length > 0 ? (
        <section className="grid grid-cols-3 gap-6 max-xl:grid-cols-2 max-lg:grid-cols-1">
          {events.map((event) => (
            <EventCard event={event} key={event.id} onOpen={() => onOpen(event)} />
          ))}
        </section>
      ) : null}
    </div>
  )
}

function SettingsTab({
  organization,
  onDelete,
  onSubmit,
}: {
  organization: Organization
  onDelete: () => void
  onSubmit: (organization: Organization) => Promise<void> | void
}) {
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setSaving(true)
    try {
      await onSubmit({
        ...organization,
        name: String(data.get('name')),
        abbreviation: String(data.get('abbreviation')),
        category: String(data.get('category')),
        academicProgram: String(data.get('academicProgram')),
        facultyAdviser: String(data.get('facultyAdviser')),
        facultyContact: String(data.get('facultyContact')),
        description: String(data.get('description')),
        mission: String(data.get('mission')),
        vision: String(data.get('vision')),
        logoUrl: String(data.get('logoUrl')),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="grid gap-5 rounded-xl bg-soms-soft p-6" onSubmit={submit}>
      <SectionTitle icon={Edit} title="Edit Organization Details" />
      <div className="grid grid-cols-2 gap-5 max-lg:grid-cols-1">
        <SettingsField defaultValue={organization.name} label="Organization Name" name="name" required />
        <SettingsField defaultValue={organization.abbreviation} label="Abbreviation" name="abbreviation" required />
        <SettingsField defaultValue={organization.category} label="Category" name="category" />
        <SettingsField defaultValue={organization.academicProgram} label="Program" name="academicProgram" />
        <SettingsField defaultValue={organization.facultyAdviser} label="Faculty Adviser" name="facultyAdviser" />
        <SettingsField defaultValue={organization.facultyContact} label="Faculty Contact Info" name="facultyContact" />
        <SettingsField className="col-span-2 max-lg:col-span-1" defaultValue={organization.logoUrl} label="Logo URL" name="logoUrl" />
        <SettingsArea className="col-span-2 max-lg:col-span-1" defaultValue={organization.description} label="Brief Description" name="description" />
        <SettingsArea defaultValue={organization.mission} label="Mission" name="mission" />
        <SettingsArea defaultValue={organization.vision} label="Vision" name="vision" />
      </div>
      <div className="flex flex-wrap justify-between gap-3">
        <Button className="bg-red-600 hover:bg-red-500" onClick={onDelete} type="button">
          <Trash2 className="size-4" />
          Delete Organization
        </Button>
        <Button disabled={saving} type="submit">
          <Save className="size-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </form>
  )
}

function SectionTitle({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
      <Icon className="size-4 text-soms-blue" />
      {title}
    </h3>
  )
}

function TextBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <strong className="text-xs uppercase tracking-wider text-soms-blue-dark">{label}</strong>
      <p className="mt-3 text-sm leading-6 text-slate-700">{value}</p>
    </div>
  )
}

function Progress({ label, muted, percent, value }: { label: string; muted?: boolean; percent: number; value: number }) {
  return (
    <div className="mt-5">
      <div className="flex justify-between text-sm font-semibold text-slate-900">
        <span>{label}</span>
        <span className="text-soms-blue-dark">{value}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
        <span className={cn('block h-full bg-soms-blue-dark', muted && 'bg-slate-400')} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1 text-xs text-slate-500">{percent}%</p>
    </div>
  )
}

function Divider() {
  return <hr className="border-soms-border" />
}

function SettingsField({
  className,
  defaultValue,
  label,
  name,
  required,
}: {
  className?: string
  defaultValue?: string
  label: string
  name: string
  required?: boolean
}) {
  return (
    <label className={cn('grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600', className)}>
      {label}
      <input className="h-12 rounded-xl border border-soms-border bg-white px-4 normal-case" defaultValue={defaultValue} name={name} required={required} />
    </label>
  )
}

function SettingsArea({
  className,
  defaultValue,
  label,
  name,
}: {
  className?: string
  defaultValue?: string
  label: string
  name: string
}) {
  return (
    <label className={cn('grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600', className)}>
      {label}
      <textarea className="min-h-28 rounded-xl border border-soms-border bg-white p-4 normal-case" defaultValue={defaultValue} name={name} />
    </label>
  )
}

function normalizeEventForm(formData: FormData) {
  if (!formData.has('membersOnly')) {
    formData.set('membersOnly', 'false')
  }
  if (!formData.get('maxParticipants')) {
    formData.set('maxParticipants', '0')
  }
  return formData
}

function sortEvents(first: EventItem, second: EventItem) {
  return `${first.eventDate} ${first.startTime}`.localeCompare(`${second.eventDate} ${second.startTime}`)
}
