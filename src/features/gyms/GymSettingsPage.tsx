import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useSession } from '@/features/session/SessionProvider'
import { GymForm } from './GymFormView'
import { updateGym } from './gymsApi'

export function GymSettingsPage() {
  const { activeGym } = useSession()
  const [saved, setSaved] = useState(false)

  if (!activeGym) return null
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">Ajustes del gimnasio</h1>
      {saved && (
        <Alert>
          <AlertDescription>Cambios guardados.</AlertDescription>
        </Alert>
      )}
      <GymForm
        key={activeGym.id}
        initial={{
          name: activeGym.name,
          monthlyFee: String(activeGym.monthlyFee),
          reminderDays: String(activeGym.reminderDays),
        }}
        submitLabel="Guardar cambios"
        onSubmit={async (value) => {
          setSaved(false)
          await updateGym(activeGym.id, value)
          setSaved(true)
        }}
      />
    </div>
  )
}
