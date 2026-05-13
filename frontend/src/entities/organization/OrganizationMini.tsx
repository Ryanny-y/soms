import { backendAssetUrl } from '../../lib/apiClient'
import { truncate } from '../../lib/format'
import { Badge } from '../../shared/ui/Badge'
import type { Organization } from '../soms/types'

export function OrganizationMini({
  organization,
  rank,
  roleLabel,
}: {
  organization: Organization
  rank?: number
  roleLabel?: string
}) {
  return (
    <article className="relative flex min-h-20 items-center gap-3 rounded-xl bg-soms-soft p-3">
      <img className="size-13 rounded-full object-cover" alt="" src={backendAssetUrl(organization.logoUrl)} />
      <div className="min-w-0">
        <h3 className="truncate font-semibold text-slate-950">{truncate(organization.name, 52)}</h3>
        <p className="mt-1 truncate text-sm text-slate-700">
          {roleLabel ? truncate(organization.description, 80) : `${organization.activeMembers} members`}
        </p>
      </div>
      {rank ? <span className="absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-amber-300 text-xs font-bold">{rank}</span> : null}
      {roleLabel ? <Badge className="ml-auto">{roleLabel}</Badge> : null}
    </article>
  )
}
