import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Card } from '../ui/Card'

export function Panel({
  title,
  icon,
  action,
  children,
}: {
  title: string
  icon: LucideIcon
  action?: ReactNode
  children: ReactNode
}) {
  const Icon = icon

  return (
    <Card className="min-h-80 p-6">
      <header className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-3 text-xl font-bold text-soms-blue-dark">
          <Icon className="size-5" strokeWidth={2} />
          {title}
        </h2>
        {action}
      </header>
      {children}
    </Card>
  )
}
