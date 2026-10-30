import { Inbox, Users } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { StatTile } from '@/components/StatTile'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { profileFromUser } from './membersApi'
import { useGymMembers } from './useGymMembers'

export function AdminHomePage() {
  const user = useRequiredUser()
  const { activeGym, activeGymId } = useSession()
  const { members, loading, error } = useGymMembers(activeGymId)
  const pending = members.filter((m) => m.status === 'pending').length
  const active = members.filter((m) => m.status === 'active').length
  // Si la lectura falla no mostramos un "0" engañoso: mostramos un guion.
  const tileValue = (count: number) => (loading ? null : error ? '—' : count)
  const firstName = profileFromUser(user).displayName.split(' ')[0]

  return (
    <div>
      <PageHeader eyebrow={`Hola, ${firstName}`} title={activeGym?.name ?? 'Tu gimnasio'} />
      <div className="grid grid-cols-2 gap-3 md:gap-4">
        <StatTile
          to="/admin/solicitudes"
          icon={Inbox}
          value={tileValue(pending)}
          label="Solicitudes pendientes"
        />
        <StatTile to="/admin/alumnos" icon={Users} value={tileValue(active)} label="Alumnos activos" />
      </div>
    </div>
  )
}
