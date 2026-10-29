import { Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import { useSession } from '@/features/session/SessionProvider'
import { useGymMembers } from './useGymMembers'

export function AdminHomePage() {
  const { activeGym, activeGymId } = useSession()
  const { members } = useGymMembers(activeGymId)
  const pending = members.filter((m) => m.status === 'pending').length
  const active = members.filter((m) => m.status === 'active').length

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">{activeGym?.name}</h1>
      <div className="grid grid-cols-2 gap-3">
        <Link to="/admin/solicitudes">
          <Card>
            <CardContent>
              <p className="text-3xl font-bold">{pending}</p>
              <p className="text-sm text-muted-foreground">Solicitudes pendientes</p>
            </CardContent>
          </Card>
        </Link>
        <Link to="/admin/alumnos">
          <Card>
            <CardContent>
              <p className="text-3xl font-bold">{active}</p>
              <p className="text-sm text-muted-foreground">Alumnos activos</p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}
