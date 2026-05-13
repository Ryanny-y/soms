import type { ReactNode } from 'react'
import { Card } from '../ui/Card'

export function Panel({
  title,
  icon,
  action,
  children,
}: {
  title: string
  icon: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <Card className="min-h-80 p-6">
      <header className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-3 text-xl font-black text-soms-blue-dark">
          <span>{icon}</span>
          {title}
        </h2>
        {action}
      </header>
      {children}
    </Card>
  )
}
