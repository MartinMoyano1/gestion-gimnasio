import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useSession } from '@/features/session/SessionProvider'
import type { Member } from '@/lib/types'
import { setMemberStatus } from './membersApi'
import { MEMBER_STATUS_LABEL } from './statusLabels'
import { useGymMembers } from './useGymMembers'

export function MembersPage() {
  const { activeGymId } = useSession()
  const { members, loading, error } = useGymMembers(activeGymId)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyUid, setBusyUid] = useState<string | null>(null)

  const students = members.filter((m) => m.status === 'active' || m.status === 'inactive')

  async function toggle(member: Member) {
    if (!activeGymId) return
    setBusyUid(member.uid)
    setActionError(null)
    try {
      await setMemberStatus(activeGymId, member.uid, member.status === 'active' ? 'inactive' : 'active')
    } catch (e) {
      console.error(e)
      setActionError('No pudimos actualizar al alumno. Intentá de nuevo.')
    } finally {
      setBusyUid(null)
    }
  }

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">Alumnos</h1>
      {(error || actionError) && (
        <Alert variant="destructive">
          <AlertDescription>{error ?? actionError}</AlertDescription>
        </Alert>
      )}
      {loading && <p className="text-muted-foreground">Cargando…</p>}
      {!loading && !error && students.length === 0 && (
        <p className="text-muted-foreground">
          Todavía no tenés alumnos. Aceptá solicitudes desde{' '}
          <Link to="/admin/solicitudes" className="text-primary underline">
            Solicitudes
          </Link>
          .
        </p>
      )}
      <ul className="grid gap-3">
        {students.map((member) => (
          <li key={member.uid}>
            <Card>
              <CardContent className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{member.displayName}</p>
                  <p className="truncate text-sm text-muted-foreground">{member.email}</p>
                  <Badge variant={member.status === 'active' ? 'default' : 'secondary'} className="mt-1">
                    {MEMBER_STATUS_LABEL[member.status]}
                  </Badge>
                </div>
                <Button variant="outline" disabled={busyUid === member.uid} onClick={() => void toggle(member)}>
                  {member.status === 'active' ? 'Dar de baja' : 'Reactivar'}
                </Button>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}
