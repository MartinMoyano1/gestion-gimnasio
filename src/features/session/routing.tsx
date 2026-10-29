import { Navigate, Outlet } from 'react-router-dom'
import { FullScreenLoader } from '@/components/FullScreenLoader'
import { AppShell } from '@/components/AppShell'
import { useAuth } from '@/features/auth/auth-context'
import type { HomeTarget } from '@/lib/home'
import { SessionProvider, useSession } from './SessionProvider'

export function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenLoader />
  if (!user) return <Navigate to="/login" replace />
  return (
    <SessionProvider>
      <AppShell />
    </SessionProvider>
  )
}

export function RequireKind({ kind }: { kind: 'owner' | 'member' }) {
  const { home } = useSession()
  if (home.kind !== kind) return <Navigate to="/" replace />
  return <Outlet />
}

const LANDING: Record<HomeTarget['kind'], string> = {
  onboarding: '/empezar',
  owner: '/admin',
  member: '/alumno',
  pending: '/estado',
  blocked: '/estado',
}

export function HomeRedirect() {
  const { home } = useSession()
  return <Navigate to={LANDING[home.kind]} replace />
}
