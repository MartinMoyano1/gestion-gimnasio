import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useRequiredUser } from '@/features/auth/auth-context'
import { MEMBER_STATUS_LABEL } from '@/features/members/statusLabels'
import { profileFromUser, requestToJoin } from '@/features/members/membersApi'
import { useSession } from '@/features/session/SessionProvider'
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
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">Unirme a un gimnasio</h1>
      <div className="grid gap-2">
        <Label htmlFor="search">Buscar gimnasio</Label>
        <Input id="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Nombre del gimnasio" />
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {gyms === null && <p className="text-muted-foreground">Cargando gimnasios…</p>}
      {gyms !== null && visible.length === 0 && <p className="text-muted-foreground">No encontramos gimnasios.</p>}
      <ul className="grid gap-3">
        {visible.map((gym) => {
          const existing = memberships.find((m) => m.gymId === gym.id)
          return (
            <li key={gym.id}>
              <Card>
                <CardContent className="flex items-center justify-between gap-3">
                  <span className="font-medium">{gym.name}</span>
                  {existing ? (
                    <Badge variant="secondary">{MEMBER_STATUS_LABEL[existing.status]}</Badge>
                  ) : (
                    <Button disabled={busyId !== null} onClick={() => void join(gym)}>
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
  )
}
