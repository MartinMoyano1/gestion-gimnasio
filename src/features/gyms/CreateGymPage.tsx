import { useNavigate } from 'react-router-dom'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { GymForm } from './GymFormView'
import { createGym } from './gymsApi'

export function CreateGymPage() {
  const user = useRequiredUser()
  const { setActiveGymId } = useSession()
  const navigate = useNavigate()

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">Creá tu gimnasio</h1>
      <GymForm
        initial={{ name: '', monthlyFee: '', reminderDays: '7' }}
        submitLabel="Crear gimnasio"
        onSubmit={async (value) => {
          const gymId = await createGym(user.uid, value)
          setActiveGymId(gymId)
          navigate('/')
        }}
      />
    </div>
  )
}
