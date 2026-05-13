import { useMemo, useState, type ReactNode } from 'react'
import { users } from '../../data/demoData'
import type { Role, User } from '../../entities/soms/types'
import { AuthContext, type AuthContextValue } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const savedRole = localStorage.getItem('soms.role') as Role | null
    return savedRole ? users.find((item) => item.role === savedRole) ?? null : null
  })

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      login(role) {
        const nextUser = users.find((item) => item.role === role) ?? users[0]
        setUser(nextUser)
        localStorage.setItem('soms.role', nextUser.role)
        localStorage.setItem('soms.token', `demo-${nextUser.role.toLowerCase()}-token`)
        return nextUser
      },
      logout() {
        setUser(null)
        localStorage.removeItem('soms.role')
        localStorage.removeItem('soms.token')
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
