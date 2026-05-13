import { useMemo, useState, type ReactNode } from 'react'
import { apiClient } from '../../lib/apiClient'
import type { User } from '../../entities/soms/types'
import { AuthContext, type AuthContextValue } from './authContext'

type ApiResponse<T> = {
  success: boolean
  message: string
  data: T
}

type AuthResponse = {
  token: string
  tokenType: string
  user: User
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('soms.user')
    return savedUser ? (JSON.parse(savedUser) as User) : null
  })

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      async login(email, password) {
        const response = await apiClient<ApiResponse<AuthResponse>>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        })
        const nextUser = response.data.user
        setUser(nextUser)
        localStorage.setItem('soms.role', nextUser.role)
        localStorage.setItem('soms.user', JSON.stringify(nextUser))
        localStorage.setItem('soms.token', response.data.token)
        return nextUser
      },
      logout() {
        setUser(null)
        localStorage.removeItem('soms.role')
        localStorage.removeItem('soms.user')
        localStorage.removeItem('soms.token')
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
