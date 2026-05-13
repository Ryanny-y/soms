import { Navigate, Outlet } from 'react-router-dom'
import type { Role } from '../../entities/soms/types'
import { homeForRole, useAuth } from '../auth/authContext'

export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { user } = useAuth()

  if (!user) {
    return <Navigate replace to="/login" />
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate replace to={homeForRole(user.role)} />
  }

  return <Outlet />
}
