import { Dumbbell, UserPlus, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { cn } from '@/lib/utils'

interface ChoiceCardProps {
  to: string
  icon: LucideIcon
  kicker: string
  title: string
  text: string
  primary?: boolean
}

function ChoiceCard({ to, icon: Icon, kicker, title, text, primary }: ChoiceCardProps) {
  return (
    <Link
      to={to}
      className={cn(
        'group flex items-center gap-4 rounded-2xl border p-5 transition-colors duration-150 active:scale-[0.99]',
        primary
          ? 'border-primary/40 bg-primary/10 hover:bg-primary/15'
          : 'border-border bg-card hover:border-primary/40 hover:bg-secondary/40',
      )}
    >
      <span
        className={cn(
          'flex size-14 shrink-0 items-center justify-center rounded-2xl',
          primary ? 'bg-primary text-primary-foreground' : 'bg-secondary text-primary',
        )}
      >
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-bold tracking-wider text-muted-foreground uppercase">{kicker}</span>
        <span className="font-display block text-xl font-bold">{title}</span>
        <span className="mt-1 block text-sm text-muted-foreground">{text}</span>
      </span>
    </Link>
  )
}

export function OnboardingPage() {
  return (
    <div>
      <PageHeader eyebrow="Bienvenido" title="¿Cómo querés usar la app?" description="Elegí una opción para empezar." />
      <div className="grid gap-4">
        <ChoiceCard
          primary
          to="/crear-gimnasio"
          icon={Dumbbell}
          kicker="Soy dueño o entrenador"
          title="Crear mi gimnasio"
          text="Configurá tu gimnasio y la cuota, y recibí a tus alumnos."
        />
        <ChoiceCard
          to="/unirme"
          icon={UserPlus}
          kicker="Soy alumno"
          title="Unirme a un gimnasio"
          text="Buscá el tuyo y pedí unirte: el dueño tiene que aceptarte."
        />
      </div>
    </div>
  )
}
