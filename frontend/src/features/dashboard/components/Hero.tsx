import { todayLabel } from '../../../lib/format'
import type { User } from '../../../entities/soms/types'

export function Hero({ user }: { user: User }) {
  const firstName = user.fullName.split(' ')[0]

  return (
    <section className="flex min-h-28 items-center gap-5 rounded-xl bg-gradient-to-r from-soms-blue to-soms-blue-dark p-6 text-white max-md:flex-col max-md:items-start">
      <div className="grid size-16 place-items-center rounded-2xl bg-white/15 text-3xl">👋</div>
      <div>
        <h1 className="text-2xl font-black">Good Evening, {firstName}!</h1>
        <p className="text-white/90">Welcome back to your dashboard</p>
      </div>
      <div className="ml-auto text-right max-md:ml-0 max-md:text-left">
        <span className="block text-xs font-black uppercase text-white/70">Today</span>
        <strong className="text-lg">{todayLabel()}</strong>
      </div>
    </section>
  )
}
