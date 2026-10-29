import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">Solicitudes</h1>
      {(error || actionError) && (
        <Alert variant="destructive">
          <AlertDescription>{error ?? actionError}</AlertDescription>
        </Alert>
      )}
      {loading && <p className="text-muted-foreground">Cargando…</p>}
      {!loading && !error && pending.length === 0 && (
        <p className="text-muted-foreground">No hay solicitudes pendientes.</p>
      )}
      <ul className="grid gap-3">
        {pending.map((member) => (
          <li key={member.uid}>
            <Card>
              <CardContent className="grid gap-3">
                <div>
                  <p className="font-medium">{member.displayName}</p>
                  <p className="text-sm text-muted-foreground">{member.email}</p>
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
  )
}
