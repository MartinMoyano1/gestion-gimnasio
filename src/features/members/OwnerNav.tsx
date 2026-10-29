import { NavLink } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useSession } from '@/features/session/SessionProvider'
import { useGymMembers } from './useGymMembers'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-sm',
    isActive ? 'font-semibold text-primary' : 'text-muted-foreground',
  )

export function OwnerNav() {
  const { home, activeGymId } = useSession()
  const { members } = useGymMembers(home.kind === 'owner' ? activeGymId : null)
  const pendingCount = members.filter((m) => m.status === 'pending').length

  if (home.kind !== 'owner') return null
  return (
    <nav aria-label="Panel del dueño" className="sticky bottom-0 flex border-t bg-background">
      <NavLink to="/admin" end className={linkClass}>
        Panel
      </NavLink>
      <NavLink to="/admin/solicitudes" className={linkClass}>
        <span className="flex items-center gap-1">
          Solicitudes
          {pendingCount > 0 && <Badge>{pendingCount}</Badge>}
        </span>
      </NavLink>
      <NavLink to="/admin/alumnos" className={linkClass}>
        Alumnos
      </NavLink>
      <NavLink to="/admin/configuracion" className={linkClass}>
        Ajustes
      </NavLink>
    </nav>
  )
}
