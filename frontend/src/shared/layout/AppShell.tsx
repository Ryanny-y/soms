import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Building2,
  CalendarDays,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Search,
  Settings,
  ShieldCheck,
  TrendingUp,
  UserCheck,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { homeForRole, useAuth } from '../../app/auth/authContext'
import type { Role } from '../../entities/soms/types'
import { initials } from '../../lib/format'
import { cn } from '../lib/cn'

type NavItem = {
  icon: LucideIcon
  key: string
  label: string
}

const adminNav: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'organizations', label: 'Organizations', icon: Building2 },
  { key: 'events', label: 'Events', icon: CalendarDays },
  { key: 'attendance', label: 'Attendance', icon: UserCheck },
  { key: 'feedback', label: 'Feedback & Evaluation', icon: MessageSquareText },
  { key: 'reports', label: 'Reports & Insights', icon: TrendingUp },
  { key: 'audit', label: 'Audit', icon: ShieldCheck },
]

const memberNav: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'organizations', label: 'My Organizations', icon: Building2 },
  { key: 'events', label: 'Events', icon: CalendarDays },
  { key: 'attendance', label: 'Attendance', icon: UserCheck },
  { key: 'portal', label: 'Student Portal', icon: GraduationCap },
  { key: 'audit', label: 'Audit', icon: ShieldCheck },
]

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

  const navItems = user.role === 'ADMIN' ? adminNav : memberNav

  return (
    <div className="grid min-h-screen grid-cols-[280px_1fr] bg-soms-bg max-lg:grid-cols-[230px_1fr] max-md:block">
      <aside className="sticky top-0 flex h-screen flex-col gap-9 bg-soms-sidebar px-4 py-7 max-md:relative max-md:h-auto">
        <button className="flex items-center gap-3 text-left" onClick={() => navigate(homeForRole(user.role))} type="button">
          <img className="size-12 rounded-xl object-cover" alt="SOM System logo" src="/SOMS_Icon.webp" />
          <div>
            <strong className="block text-lg font-bold leading-tight text-soms-blue-dark">SOM SYSTEM</strong>
            <span className="block max-w-40 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-600">
              Student Organization Management
            </span>
          </div>
        </button>

        <nav className="grid gap-2">
          {navItems.map(({ key, label, icon: Icon }) => {
            const disabled = key === 'feedback' || key === 'reports'
            const route = `/${user.role === 'ADMIN' ? 'admin' : 'member'}/${key}`
            const active = location.pathname === route || location.pathname.startsWith(`${route}/`)

            return (
              <button
                className={cn(
                  'relative flex min-h-11 items-center gap-3 rounded-lg px-4 text-left font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700',
                  active && 'bg-blue-50 text-blue-700 after:absolute after:right-0 after:h-8 after:w-1 after:rounded-full after:bg-blue-600',
                )}
                disabled={disabled}
                key={key}
                onClick={() => navigate(route)}
                type="button"
              >
                <Icon className={cn('size-5', active ? 'text-blue-700' : 'text-slate-600')} strokeWidth={2} />
                {label}
              </button>
            )
          })}
        </nav>

        <div className="mt-auto grid gap-2 border-t border-blue-100 pt-5">
          <button className="flex min-h-11 items-center gap-3 rounded-lg px-4 text-left font-medium text-slate-500" type="button">
            <HelpCircle className="size-5" strokeWidth={2} />
            Help Center
          </button>
          <button className="flex min-h-11 items-center gap-3 rounded-lg px-4 text-left font-medium text-slate-500" onClick={signOut} type="button">
            <LogOut className="size-5" strokeWidth={2} />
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
      <div className="flex h-11 w-[min(450px,38vw)] items-center gap-3 rounded-full border border-soms-border bg-soms-soft px-5 text-slate-400 max-md:w-full">
        <Search className="size-5" strokeWidth={2} />
        <span>Search...</span>
      </div>
      <div className="flex items-center gap-5">
        <span className="relative text-slate-500">
          <Bell className="size-5" strokeWidth={2} />
          <span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-red-700 text-[10px] font-bold text-white">3</span>
        </span>
        <Settings className="size-5 text-slate-500" strokeWidth={2} />
        <div className="border-l border-soms-border pl-5 text-right">
          <strong className="block text-sm font-bold text-soms-blue-dark">{user.fullName}</strong>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            {role === 'ADMIN' ? 'System Admin' : 'Member'}
          </span>
        </div>
        <div className="grid size-11 place-items-center rounded-full bg-soms-blue-dark text-lg font-bold text-white">
          {initials(user.fullName)}
        </div>
      </div>
    </header>
  )
}
