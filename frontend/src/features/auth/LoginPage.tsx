import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogIn, Lock, Mail } from 'lucide-react'
import { homeForRole, useAuth } from '../../app/auth/authContext'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')

    try {
      const user = await login(email, password)
      navigate(homeForRole(user.role), { replace: true })
    } catch {
      setError('Invalid credentials. Try admin/admin123 or member/member123.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f4f5ff] px-5 py-10">
      <form
        className="w-[min(446px,100%)] rounded-xl border border-slate-100 bg-white px-8 pb-8 pt-10 text-slate-900 shadow-2xl shadow-slate-300/70"
        onSubmit={submit}
      >
        <div className="mb-9 grid justify-items-center">
          <img
            className="size-[62px] rounded-xl object-cover shadow-[0_0_0_5px_rgba(59,130,246,0.16),0_8px_20px_rgba(11,69,173,0.28)]"
            alt="SOM System logo"
            src="/SOMS_Icon.webp"
          />
          <h1 className="mt-6 text-2xl font-bold text-soms-blue-dark">SOM SYSTEM</h1>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.22em] text-slate-500">
            Student Organization Management
          </p>
        </div>

        <div className="grid gap-6">
          <label className="grid gap-2 text-sm font-semibold">
            Email Address
            <span className="flex h-12 items-center gap-2 rounded-xl border border-soms-blue bg-soms-soft px-3 shadow-[0_0_0_2px_rgba(11,69,173,0.12)]">
              <Mail className="size-5 shrink-0 text-slate-500" strokeWidth={1.8} />
              <input
                className="h-full min-w-0 flex-1 bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
                name="email"
                placeholder="Enter your email"
                type="text"
              />
            </span>
          </label>

          <label className="grid gap-2 text-sm font-semibold">
            Password
            <span className="flex h-12 items-center gap-2 rounded-xl border border-soms-border bg-soms-soft px-3">
              <Lock className="size-5 shrink-0 text-slate-500" strokeWidth={1.8} />
              <input
                className="h-full min-w-0 flex-1 bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
                name="password"
                placeholder="Enter your password"
                type="password"
              />
            </span>
          </label>

          <div className="flex items-center justify-between gap-4 text-sm">
            <label className="flex items-center gap-2 text-slate-600">
              <input className="size-4 rounded border-slate-300" name="remember" type="checkbox" />
              Remember me
            </label>
            <button className="font-semibold text-soms-blue-dark" type="button">
              Forgot password?
            </button>
          </div>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>
          ) : null}

          <button
            className="flex min-h-12 items-center justify-center gap-3 rounded-xl bg-soms-blue px-5 font-bold text-white shadow-lg shadow-blue-900/25 transition hover:bg-soms-blue-dark disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isSubmitting}
            type="submit"
          >
            <LogIn className="size-5 shrink-0" strokeWidth={2.2} />
            {isSubmitting ? 'Signing In...' : 'Sign In'}
          </button>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 text-center text-xs text-slate-600">
          Don't have an account?{' '}
          <button className="font-bold text-soms-blue-dark" type="button">
            Contact Administrator
          </button>
        </div>
      </form>
    </main>
  )
}
