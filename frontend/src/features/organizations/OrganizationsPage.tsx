import { useState } from 'react'
import { organizations as seedOrganizations, memberOrganizationIds } from '../../data/demoData'
import { OrganizationCard } from '../../entities/organization/OrganizationCard'
import type { Organization } from '../../entities/soms/types'
import { useAuth } from '../../app/auth/authContext'
import { Button } from '../../shared/ui/Button'
import { PageHeader } from '../../shared/ui/PageHeader'
import { OrganizationFormModal } from './OrganizationFormModal'

export function OrganizationsPage() {
  const { user } = useAuth()
  const [organizations, setOrganizations] = useState(seedOrganizations)
  const [modalOpen, setModalOpen] = useState(false)

  if (!user) {
    return null
  }

  const visibleOrganizations =
    user.role === 'ADMIN'
      ? organizations
      : organizations.filter((organization) => memberOrganizationIds.includes(organization.id))

  function addOrganization(organization: Organization) {
    setOrganizations((current) => [organization, ...current])
    setModalOpen(false)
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
                + Register Organization
              </Button>
            ) : null}
            <Button variant="success" type="button">
              ⟳ Refresh
            </Button>
          </>
        }
      />
      <section className="grid grid-cols-3 gap-6 max-xl:grid-cols-2 max-lg:grid-cols-1">
        {visibleOrganizations.map((organization) => (
          <OrganizationCard key={organization.id} organization={organization} />
        ))}
      </section>
      {modalOpen ? <OrganizationFormModal onClose={() => setModalOpen(false)} onSubmit={addOrganization} /> : null}
    </div>
  )
}
