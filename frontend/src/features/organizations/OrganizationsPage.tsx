import { Plus, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../app/auth/authContext'
import { OrganizationCard } from '../../entities/organization/OrganizationCard'
import type { Organization } from '../../entities/soms/types'
import { apiClient } from '../../lib/apiClient'
import { Button } from '../../shared/ui/Button'
import { EmptyState } from '../../shared/ui/EmptyState'
import { PageHeader } from '../../shared/ui/PageHeader'
import { OrganizationFormModal } from './OrganizationFormModal'

export function OrganizationsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const loadOrganizations = useCallback(async () => {
    if (!user) {
      return
    }
    setLoading(true)
    setError(null)
    try {
      const path = user.role === 'ADMIN' ? '/admin/organizations' : '/member/organizations'
      setOrganizations(await apiClient<Organization[]>(path))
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
      {loading ? <EmptyState message="Loading organizations..." /> : null}
      {error ? <EmptyState message={error} /> : null}
      {!loading && !error && organizations.length === 0 ? <EmptyState message="No organizations registered yet" /> : null}
      {!loading && !error && organizations.length > 0 ? (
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
      {modalOpen ? <OrganizationFormModal onClose={() => setModalOpen(false)} onSubmit={addOrganization} /> : null}
    </div>
  )
}
