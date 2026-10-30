import { Inbox } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '@/components/Avatar'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useSession } from '@/features/session/SessionProvider'
import type { Member } from '@/lib/types'
import { setMemberStatus } from './membersApi'
import { useGymMembers } from './useGymMembers'

export function RequestsPage() {
  const { activeGymId } = useSession()
  const { members, loading, error } = useGymMembers(activeGymId)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyUid, setBusyUid] = useState<string | null>(null)

  const pending = members.filter((m) => m.status === 'pending')

  async function decide(member: Member, status: 'active' | 'rejected') {
    if (!activeGymId) return
    setBusyUid(member.uid)
    setActionError(null)
    try {
      await setMemberStatus(activeGymId, member.uid, status)
    } catch (e) {
      console.error(e)
      setActionError('No pudimos actualizar la solicitud. Intentá de nuevo.')
    } finally {
      setBusyUid(null)
    }
  }

  return (
    <div>
      <PageHeader title="Solicitudes" description="Aceptá o rechazá a quienes quieren sumarse a tu gimnasio." />
      <div className="grid gap-4">
        {(error || actionError) && (
          <Alert variant="destructive">
            <AlertDescription>{error ?? actionError}</AlertDescription>
          </Alert>
        )}
        {loading && (
          <div className="grid gap-3 md:grid-cols-2" aria-busy="true">
            <span className="sr-only">Cargando…</span>
            <Skeleton className="h-36" />
            <Skeleton className="h-36" />
          </div>
        )}
        {!loading && !error && pending.length === 0 && (
          <EmptyState icon={Inbox} message="No hay solicitudes pendientes." />
        )}
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {pending.map((member) => (
            <li key={member.uid}>
              <Card className="h-full">
                <CardContent className="grid grid-cols-1 gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={member.displayName} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{member.displayName}</p>
                      <p className="truncate text-sm text-muted-foreground">{member.email}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      disabled={busyUid === member.uid}
                      aria-label={`Aceptar a ${member.displayName}`}
                      onClick={() => void decide(member, 'active')}
                    >
                      Aceptar
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busyUid === member.uid}
                      aria-label={`Rechazar a ${member.displayName}`}
                      onClick={() => void decide(member, 'rejected')}
                    >
                      Rechazar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
