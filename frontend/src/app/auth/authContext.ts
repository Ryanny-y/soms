import { createContext, useContext } from 'react'
import type { Role, User } from '../../entities/soms/types'

export type AuthContextValue = {
  user: User | null
  login: (email: string, password: string) => Promise<User>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export function homeForRole(role: Role) {
  return role === 'ADMIN' ? '/admin/dashboard' : '/member/dashboard'
}
