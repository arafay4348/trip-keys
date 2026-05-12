import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'

type Guard = 'admin' | 'user' | 'any'

export function ProtectedRoute({
  children,
  guard = 'any',
}: {
  children: ReactNode
  guard?: Guard
}) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (guard === 'admin' && user.role !== 'admin') {
    return <Navigate to="/app/cars" replace />
  }

  if (guard === 'user' && user.role === 'admin') {
    return <Navigate to="/admin" replace />
  }

  return <>{children}</>
}
