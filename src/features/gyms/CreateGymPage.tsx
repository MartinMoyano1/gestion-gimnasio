import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardContent } from '@/components/ui/card'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { GymForm } from './GymFormView'
import { createGym } from './gymsApi'

export function CreateGymPage() {
  const user = useRequiredUser()
  const { setActiveGymId } = useSession()
  const navigate = useNavigate()

  return (
    <div>
      <PageHeader eyebrow="Nuevo gimnasio" title="Creá tu gimnasio" description="Podés cambiar estos datos cuando quieras." />
      <Card>
        <CardContent>
          <GymForm
            initial={{ name: '', monthlyFee: '', reminderDays: '7' }}
            submitLabel="Crear gimnasio"
            onSubmit={async (value) => {
              const gymId = await createGym(user.uid, value)
              setActiveGymId(gymId)
              navigate('/')
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}
