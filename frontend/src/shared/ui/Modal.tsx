import { Building2, X } from 'lucide-react'
import type { ReactNode } from 'react'

export function Modal({
  title,
  subtitle,
  children,
  onClose,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-6">
      <article className="flex max-h-[90vh] w-[min(896px,95vw)] flex-col overflow-hidden rounded-xl bg-white">
        <header className="flex shrink-0 items-start justify-between gap-6 bg-soms-blue p-8 text-white">
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/15">
              <Building2 className="size-6" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
            <h2 className="text-3xl font-bold">{title}</h2>
            {subtitle ? <p className="mt-1 text-white/85">{subtitle}</p> : null}
            </div>
          </div>
          <button className="grid size-9 place-items-center rounded-full text-white/90 transition hover:bg-white/10" onClick={onClose} type="button">
            <X className="size-5" strokeWidth={2.2} />
          </button>
        </header>
        <div className="min-h-0 overflow-auto">{children}</div>
      </article>
    </div>
  )
}
