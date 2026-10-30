import { ChevronDown, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useSession } from './SessionProvider'

export function GymSwitcher({ className }: { className?: string }) {
  const { ownedGyms, memberships, gymsById, activeGymId, setActiveGymId } = useSession()
  const navigate = useNavigate()

  const options = [
    ...ownedGyms.map((gym) => ({ id: gym.id, label: `${gym.name} (dueño)` })),
    ...memberships
      .filter((m) => !ownedGyms.some((gym) => gym.id === m.gymId))
      .map((m) => ({
        id: m.gymId,
        label: `${gymsById[m.gymId]?.name ?? '…'}${m.status === 'pending' ? ' (pendiente)' : ''}`,
      })),
  ]

  return (
    <div className={cn('flex min-w-0 items-center gap-2', className)}>
      {options.length > 0 ? (
        <div className="relative min-w-0 flex-1">
          <select
            aria-label="Gimnasio activo"
            className="h-11 w-full min-w-0 appearance-none truncate rounded-full border border-input bg-card pr-10 pl-4 text-sm font-semibold text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
            value={activeGymId ?? ''}
            onChange={(e) => {
              setActiveGymId(e.target.value)
              navigate('/')
            }}
          >
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      ) : (
        <Logo className="flex-1" />
      )}
      <Link
        to="/empezar"
        aria-label="Agregar otro gimnasio"
        className={cn(buttonVariants({ variant: 'outline', size: 'icon' }), 'rounded-full')}
      >
        <Plus aria-hidden="true" />
      </Link>
    </div>
  )
}
