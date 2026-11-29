import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../contexts/useAuth'
import type { UserRole } from '../../types/database'
import { Card } from '../ui/Card'
import { Container } from '../ui/Container'

type ProtectedRouteProps = {
  allowedRole: UserRole
}

export function ProtectedRoute({ allowedRole }: ProtectedRouteProps) {
  const { session, profile, role, loading, error } = useAuth()

  if (loading) {
    return (
      <section className="py-12 md:py-16" aria-busy="true" aria-label="Loading workspace">
        <Container>
          <Card className="mx-auto max-w-3xl animate-pulse p-5 md:p-6">
            <div className="h-8 w-2/3 rounded-lg bg-softgray" />
            <div className="mt-5 h-5 w-full rounded-lg bg-softgray" />
          </Card>
        </Container>
      </section>
    )
  }

  if (!session) return <Navigate to="/login" replace />
  if (!profile || !role) {
    return <Navigate to="/login" replace state={{ authError: error }} />
  }
  if (role !== allowedRole) {
    return <Navigate to={role === 'admin' ? '/admin' : '/teacher'} replace />
  }

  return <Outlet />
}
