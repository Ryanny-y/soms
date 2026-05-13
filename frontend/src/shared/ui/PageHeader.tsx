import type { ReactNode } from 'react'

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle: string
  actions?: ReactNode
}) {
  return (
    <header className="flex items-center justify-between gap-4 px-4 py-3 max-md:flex-col max-md:items-start">
      <div>
        <h1 className="text-3xl font-black text-soms-blue-dark">{title}</h1>
        <p className="mt-1 text-slate-700">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </header>
  )
}
