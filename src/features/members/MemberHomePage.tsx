import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { profileFromUser } from './membersApi'

export function MemberHomePage() {
  const user = useRequiredUser()
  const { activeGym } = useSession()

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">Hola, {profileFromUser(user).displayName}</h1>
      <Card>
        <CardHeader>
          <CardTitle>{activeGym?.name}</CardTitle>
          <CardDescription>Ya sos parte del gimnasio.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Muy pronto vas a ver acá tu rutina y el estado de tu cuota.
        </CardContent>
      </Card>
    </div>
  )
}
