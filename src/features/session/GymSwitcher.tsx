import { Link, useNavigate } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useSession } from './SessionProvider'

export function GymSwitcher() {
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
    <div className="flex min-w-0 items-center gap-2">
      {options.length > 0 ? (
        <select
          aria-label="Gimnasio activo"
          className="h-11 min-w-0 rounded-lg border border-input bg-background px-2 text-base"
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
      ) : (
        <span className="font-semibold">Gestión Gimnasio</span>
      )}
      <Link
        to="/empezar"
        aria-label="Agregar otro gimnasio"
        className={cn(buttonVariants({ variant: 'outline', size: 'icon' }), 'size-11')}
      >
        +
      </Link>
    </div>
  )
}
