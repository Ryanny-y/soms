import { ArrowRight } from 'lucide-react'
import { backendAssetUrl } from '../../lib/apiClient'
import { truncate } from '../../lib/format'
import { Badge } from '../../shared/ui/Badge'
import { Card } from '../../shared/ui/Card'
import { Metric } from '../../shared/ui/Metric'
import type { Organization } from '../soms/types'

export function OrganizationCard({ organization, onOpen }: { organization: Organization; onOpen?: () => void }) {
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
      <button className="inline-flex w-fit items-center gap-2 font-bold text-soms-blue" onClick={onOpen} type="button">
        <ArrowRight className="size-5" />
        Click to open details
      </button>
      <div className="grid grid-cols-2 gap-3">
        <Metric label="Total Members" value={organization.totalMembers} />
        <Metric label="Active Members" value={organization.activeMembers} />
      </div>
    </Card>
  )
}
