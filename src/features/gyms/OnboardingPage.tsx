import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function OnboardingPage() {
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">¿Cómo querés usar la app?</h1>
      <Link to="/crear-gimnasio" className={cn(buttonVariants({ size: 'lg' }), 'h-14')}>
        Crear mi gimnasio
      </Link>
      <Link to="/unirme" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-14')}>
        Unirme a un gimnasio
      </Link>
      <p className="text-sm text-muted-foreground">
        Si sos dueño o entrenador, creá tu gimnasio. Si sos alumno, buscá el tuyo y pedí unirte: el dueño tiene que
        aceptarte.
      </p>
    </div>
  )
}
