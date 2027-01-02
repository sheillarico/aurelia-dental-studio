import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import FullPageLoader from '../../shared/ui/FullPageLoader'
import { homePathForRole } from './rbac'
import type { UserRole } from './types'
import { useAuth } from './useAuth'

interface ProtectedRouteProps {
  allowedRoles?: UserRole[]
  children: ReactNode
}

/**
 * Client-side navigation guard for UX only — the Laravel API independently enforces
 * role and branch authorization on every protected endpoint.
 */
export default function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <FullPageLoader message="Checking your session…" />
  }

  if (status === 'unauthenticated' || !user) {
    const from = `${location.pathname}${location.search}`
    return <Navigate to="/login" state={{ from }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={homePathForRole(user.role)} replace />
  }

  return <>{children}</>
}
