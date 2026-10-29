import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { cancelRequest } from './membersApi'

export function StatusPage() {
  const user = useRequiredUser()
  const { home, gymsById } = useSession()
  const [error, setError] = useState<string | null>(null)

  if (home.kind !== 'pending' && home.kind !== 'blocked') return <Navigate to="/" replace />

  const gymId = home.gymId
  const gymName = gymsById[gymId]?.name ?? 'el gimnasio'

  async function cancel() {
    setError(null)
    try {
      await cancelRequest(gymId, user.uid)
    } catch (e) {
      console.error(e)
      setError('No pudimos cancelar la solicitud. Intentá de nuevo.')
    }
  }

  let title = 'Esperando aprobación'
  let description = `Tu solicitud para unirte a ${gymName} está pendiente. Cuando el dueño la acepte vas a poder entrar.`
  if (home.kind === 'blocked' && home.status === 'rejected') {
    title = 'Solicitud rechazada'
    description = `${gymName} no aceptó tu solicitud.`
  } else if (home.kind === 'blocked') {
    title = 'Membresía inactiva'
    description = `Tu membresía en ${gymName} está inactiva. Hablá con el gimnasio para reactivarla.`
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {home.kind === 'pending' && (
          <Button variant="outline" onClick={() => void cancel()}>
            Cancelar solicitud
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
