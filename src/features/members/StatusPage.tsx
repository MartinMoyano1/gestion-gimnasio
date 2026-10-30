import { CircleX, CirclePause, Hourglass, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { cn } from '@/lib/utils'
import { cancelRequest } from './membersApi'

interface Tone {
  icon: LucideIcon
  iconClass: string
  haloClass: string
}

const TONES: Record<'pending' | 'rejected' | 'inactive', Tone> = {
  pending: { icon: Hourglass, iconClass: 'text-primary', haloClass: 'bg-primary' },
  rejected: { icon: CircleX, iconClass: 'text-destructive', haloClass: 'bg-destructive' },
  inactive: { icon: CirclePause, iconClass: 'text-warning', haloClass: 'bg-warning' },
}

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

  let tone = TONES.pending
  let title = 'Esperando aprobación'
  let description = `Tu solicitud para unirte a ${gymName} está pendiente. Cuando el dueño la acepte vas a poder entrar.`
  if (home.kind === 'blocked' && home.status === 'rejected') {
    tone = TONES.rejected
    title = 'Solicitud rechazada'
    description = `${gymName} no aceptó tu solicitud.`
  } else if (home.kind === 'blocked') {
    tone = TONES.inactive
    title = 'Membresía inactiva'
    description = `Tu membresía en ${gymName} está inactiva. Hablá con el gimnasio para reactivarla.`
  }
  const Icon = tone.icon

  return (
    <div className="flex flex-col items-center gap-6 py-10 text-center">
      <div className="relative flex size-28 items-center justify-center rounded-full border border-border bg-card">
        <span aria-hidden="true" className={cn('absolute inset-2 rounded-full opacity-30 blur-2xl', tone.haloClass)} />
        <Icon className={cn('relative size-12', tone.iconClass)} aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h1 className="display-title text-3xl">{title}</h1>
        <p className="mx-auto max-w-sm text-sm text-muted-foreground">{description}</p>
      </div>
      {error && (
        <Alert variant="destructive" className="max-w-sm">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {home.kind === 'pending' && (
        <Button variant="outline" size="lg" onClick={() => void cancel()}>
          Cancelar solicitud
        </Button>
      )}
    </div>
  )
}
