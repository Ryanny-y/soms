import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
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
          <div className="grid size-[62px] place-items-center rounded-xl bg-blue-100 shadow-[0_0_0_5px_rgba(59,130,246,0.16),0_8px_20px_rgba(11,69,173,0.28)]">
            <div className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-sky-300 via-sky-100 to-soms-blue text-3xl font-black text-soms-blue-dark shadow-inner shadow-white">
              S
            </div>
          </div>
          <h1 className="mt-6 text-2xl font-black text-soms-blue-dark">SOM SYSTEM</h1>
          <p className="mt-1 text-xs font-black uppercase tracking-[0.22em] text-slate-500">
            Student Organization Management
          </p>
        </div>

        <div className="grid gap-6">
          <label className="grid gap-2 text-sm font-semibold">
            Email Address
            <span className="flex h-12 items-center gap-2 rounded-xl border border-soms-blue bg-soms-soft px-3 shadow-[0_0_0_2px_rgba(11,69,173,0.12)]">
              <MailIcon />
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
              <LockIcon />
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
            className="flex min-h-12 items-center justify-center gap-3 rounded-xl bg-soms-blue px-5 font-black text-white shadow-lg shadow-blue-900/25 transition hover:bg-soms-blue-dark disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isSubmitting}
            type="submit"
          >
            <SignInIcon />
            {isSubmitting ? 'Signing In...' : 'Sign In'}
          </button>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 text-center text-xs text-slate-600">
          Don't have an account?{' '}
          <button className="font-black text-soms-blue-dark" type="button">
            Contact Administrator
          </button>
        </div>
      </form>
    </main>
  )
}

function MailIcon() {
  return (
    <svg className="size-5 shrink-0 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16v12H4z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m4 7 8 6 8-6" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg className="size-5 shrink-0 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 10h10v9H7z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 10V8a3 3 0 1 1 6 0v2" />
      <path strokeLinecap="round" d="M12 14v1.5" />
    </svg>
  )
}

function SignInIcon() {
  return (
    <svg className="size-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 7V5h9v14H9v-2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h10" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m10 9 3 3-3 3" />
    </svg>
  )
}
