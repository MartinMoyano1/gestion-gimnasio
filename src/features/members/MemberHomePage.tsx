import { CalendarClock, Dumbbell, type LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { profileFromUser } from './membersApi'

function ComingSoonCard({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <Card>
      <CardContent className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-lg font-bold">{title}</p>
            <Badge variant="secondary">Próximamente</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export function MemberHomePage() {
  const user = useRequiredUser()
  const { activeGym } = useSession()

  return (
    <div>
      <PageHeader title={`Hola, ${profileFromUser(user).displayName}`} description="Bienvenido a tu gimnasio." />
      <div className="grid grid-cols-1 gap-4">
        <Card className="relative">
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-primary" />
          <CardHeader>
            <CardTitle>{activeGym?.name}</CardTitle>
            <CardDescription>Ya sos parte del gimnasio.</CardDescription>
          </CardHeader>
        </Card>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
          <ComingSoonCard icon={Dumbbell} title="Tu rutina" text="Muy pronto vas a ver acá tu rutina del día." />
          <ComingSoonCard
            icon={CalendarClock}
            title="Tu cuota"
            text="Muy pronto vas a ver el estado y el vencimiento de tu cuota."
          />
        </div>
      </div>
    </div>
  )
}
