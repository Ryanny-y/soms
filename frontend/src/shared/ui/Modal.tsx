import { X } from 'lucide-react'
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
      <article className="max-h-[90vh] w-[min(896px,95vw)] overflow-auto rounded-xl bg-white">
        <header className="flex min-h-30 items-start justify-between gap-6 bg-gradient-to-r from-soms-blue to-soms-blue-dark p-8 text-white">
          <div>
            <h2 className="text-3xl font-bold">{title}</h2>
            {subtitle ? <p className="mt-1 text-white/85">{subtitle}</p> : null}
          </div>
          <button className="grid size-9 place-items-center rounded-full text-white/90 transition hover:bg-white/10" onClick={onClose} type="button">
            <X className="size-5" strokeWidth={2.2} />
          </button>
        </header>
        {children}
      </article>
    </div>
  )
}
