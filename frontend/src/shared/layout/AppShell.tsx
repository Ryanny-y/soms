import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { initials } from '../../lib/format'
import { homeForRole, useAuth } from '../../app/auth/authContext'
import type { Role } from '../../entities/soms/types'
import { cn } from '../lib/cn'

const adminNav = [
  ['dashboard', 'Dashboard'],
  ['organizations', 'Organizations'],
  ['events', 'Events'],
  ['attendance', 'Attendance'],
  ['feedback', 'Feedback & Evaluation'],
  ['reports', 'Reports & Insights'],
  ['audit', 'Audit'],
] as const

const memberNav = [
  ['dashboard', 'Dashboard'],
  ['organizations', 'My Organizations'],
  ['events', 'Events'],
  ['attendance', 'Attendance'],
  ['portal', 'Student Portal'],
  ['audit', 'Audit'],
] as const

export function AppShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  if (!user) {
    return null
  }

  function signOut() {
    logout()
    navigate('/login')
  }

  return (
    <div className="grid min-h-screen grid-cols-[280px_1fr] bg-soms-bg max-lg:grid-cols-[230px_1fr] max-md:block">
      <aside className="sticky top-0 flex h-screen flex-col gap-9 bg-soms-sidebar px-4 py-7 max-md:relative max-md:h-auto">
        <button className="flex items-center gap-3 text-left" onClick={() => navigate(homeForRole(user.role))} type="button">
          <div className="grid size-12 place-items-center rounded-xl bg-blue-100 text-3xl font-black text-soms-blue shadow-inner shadow-blue-300">
            S
          </div>
          <div>
            <strong className="block text-lg font-black text-soms-blue-dark">SOM SYSTEM</strong>
            <span className="block max-w-40 text-[10px] font-black uppercase tracking-[0.18em] text-slate-600">
              Student Organization Management
            </span>
          </div>
        </button>
        <nav className="grid gap-2">
          {(user.role === 'ADMIN' ? adminNav : memberNav).map(([key, label]) => {
            const disabled = key === 'feedback' || key === 'reports'
            const route = `/${user.role === 'ADMIN' ? 'admin' : 'member'}/${key}`
            const active = location.pathname === route
            return (
              <button
                className={cn(
                  'relative flex min-h-11 items-center gap-3 rounded-lg px-4 text-left font-semibold text-slate-600 transition',
                  active && 'bg-blue-50 text-blue-700 after:absolute after:right-0 after:h-8 after:w-1 after:rounded-full after:bg-blue-600',
                )}
                disabled={disabled}
                key={key}
                onClick={() => navigate(route)}
                type="button"
              >
                <span className="grid size-5 place-items-center font-black text-soms-blue">{iconFor(key)}</span>
                {label}
              </button>
            )
          })}
        </nav>
        <div className="mt-auto grid gap-2 border-t border-blue-100 pt-5">
          <button className="flex min-h-11 items-center gap-3 rounded-lg px-4 text-left font-semibold text-slate-500" type="button">
            <span className="grid size-5 place-items-center">?</span>
            Help Center
          </button>
          <button className="flex min-h-11 items-center gap-3 rounded-lg px-4 text-left font-semibold text-slate-500" onClick={signOut} type="button">
            <span className="grid size-5 place-items-center">↳</span>
            Sign Out
          </button>
        </div>
      </aside>
      <section className="min-w-0">
        <Topbar role={user.role} />
        <main className="p-6 max-md:p-4">
          <Outlet />
        </main>
      </section>
    </div>
  )
}

function Topbar({ role }: { role: Role }) {
  const { user } = useAuth()

  if (!user) {
    return null
  }

  return (
    <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between gap-4 border-b border-soms-border bg-white/65 px-8 backdrop-blur max-md:h-auto max-md:flex-col max-md:items-start max-md:p-4">
      <div className="flex h-11 w-[min(450px,38vw)] items-center rounded-full border border-soms-border bg-soms-soft px-5 text-slate-400 max-md:w-full">
        ⌕ Search...
      </div>
      <div className="flex items-center gap-5">
        <span className="grid size-5 place-items-center rounded-full bg-red-700 text-xs font-black text-white">3</span>
        <span className="text-xl text-slate-500">⚙</span>
        <div className="border-l border-soms-border pl-5 text-right">
          <strong className="block text-sm font-black text-soms-blue-dark">{user.fullName}</strong>
          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-500">
            {role === 'ADMIN' ? 'System Admin' : 'Member'}
          </span>
        </div>
        <div className="grid size-11 place-items-center rounded-full bg-soms-blue-dark text-lg font-black text-white">
          {initials(user.fullName)}
        </div>
      </div>
    </header>
  )
}

function iconFor(key: string) {
  return (
    {
      dashboard: '▦',
      organizations: '▦',
      events: '▣',
      attendance: '♙',
      portal: '▱',
      audit: '◎',
      feedback: '▧',
      reports: '⌁',
    }[key] ?? '•'
  )
}
