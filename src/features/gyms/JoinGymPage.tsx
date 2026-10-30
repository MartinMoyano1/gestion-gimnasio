import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useRequiredUser } from '@/features/auth/auth-context'
import { MEMBER_STATUS_LABEL } from '@/features/members/statusLabels'
import { profileFromUser, requestToJoin } from '@/features/members/membersApi'
import { useSession } from '@/features/session/SessionProvider'
import { initials } from '@/lib/avatar'
import type { Gym } from '@/lib/types'
import { filterGyms } from './gymSearch'
import { listGyms } from './gymsApi'

export function JoinGymPage() {
  const user = useRequiredUser()
  const { memberships, setActiveGymId } = useSession()
  const navigate = useNavigate()
  const [gyms, setGyms] = useState<Gym[] | null>(null)
  const [term, setTerm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    listGyms()
      .then(setGyms)
      .catch((e) => {
        console.error(e)
        setError('No pudimos cargar los gimnasios. Revisá tu conexión.')
        setGyms([])
      })
  }, [])

  const visible = useMemo(
    () => filterGyms(gyms ?? [], term).filter((gym) => gym.ownerUid !== user.uid),
    [gyms, term, user.uid],
  )

  async function join(gym: Gym) {
    setBusyId(gym.id)
    setError(null)
    try {
      await requestToJoin(gym.id, profileFromUser(user))
      setActiveGymId(gym.id)
      navigate('/estado')
    } catch (e) {
      console.error(e)
      setError('No pudimos enviar la solicitud. Intentá de nuevo.')
      setBusyId(null)
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Alumnos" title="Unirme a un gimnasio" description="Buscá el tuyo y pedí unirte." />
      <div className="grid grid-cols-1 gap-5">
        <div className="grid gap-2">
          <Label htmlFor="search">Buscar gimnasio</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="search"
              className="pl-11"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Nombre del gimnasio"
            />
          </div>
        </div>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {gyms === null && (
          <div className="grid gap-3" aria-busy="true">
            <span className="sr-only">Cargando gimnasios…</span>
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        )}
        {gyms !== null && visible.length === 0 && <EmptyState icon={Search} message="No encontramos gimnasios." />}
        <ul className="grid grid-cols-1 gap-3">
          {visible.map((gym) => {
            const existing = memberships.find((m) => m.gymId === gym.id)
            return (
              <li key={gym.id} className="min-w-0">
                <Card>
                  <CardContent className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    <span
                      aria-hidden="true"
                      className="display-number flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-lg text-primary-foreground"
                    >
                      {initials(gym.name)}
                    </span>
                    <span className="min-w-0 flex-1 basis-16 font-semibold break-words line-clamp-2">{gym.name}</span>
                    {existing ? (
                      <Badge variant="secondary" className="ml-auto">{MEMBER_STATUS_LABEL[existing.status]}</Badge>
                    ) : (
                      <Button className="ml-auto" disabled={busyId !== null} onClick={() => void join(gym)}>
                        Pedir unirme
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
