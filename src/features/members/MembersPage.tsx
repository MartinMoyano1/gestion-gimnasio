import { Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/Avatar'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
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
    <div>
      <PageHeader title="Alumnos" description="Quienes ya forman parte de tu gimnasio." />
      <div className="grid gap-4">
        {(error || actionError) && (
          <Alert variant="destructive">
            <AlertDescription>{error ?? actionError}</AlertDescription>
          </Alert>
        )}
        {loading && (
          <div className="grid gap-3 md:grid-cols-2" aria-busy="true">
            <span className="sr-only">Cargando…</span>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        )}
        {!loading && !error && students.length === 0 && (
          <EmptyState
            icon={Users}
            message={
              <>
                Todavía no tenés alumnos. Aceptá solicitudes desde{' '}
                <Link to="/admin/solicitudes" className="font-semibold text-primary underline">
                  Solicitudes
                </Link>
                .
              </>
            }
          />
        )}
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {students.map((member) => (
            <li key={member.uid}>
              <Card className="h-full">
                <CardContent className="flex items-center gap-3">
                  <Avatar name={member.displayName} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{member.displayName}</p>
                    <p className="truncate text-sm text-muted-foreground">{member.email}</p>
                    <Badge variant={member.status === 'active' ? 'success' : 'secondary'} className="mt-1.5">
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
    </div>
  )
}
