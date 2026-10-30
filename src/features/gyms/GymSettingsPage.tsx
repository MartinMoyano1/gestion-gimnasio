import { Check } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'
import { useSession } from '@/features/session/SessionProvider'
import { GymForm } from './GymFormView'
import { updateGym } from './gymsApi'

export function GymSettingsPage() {
  const { activeGym } = useSession()
  const [saved, setSaved] = useState(false)

  if (!activeGym) return null
  return (
    <div>
      <PageHeader eyebrow={activeGym.name} title="Ajustes del gimnasio" />
      <div className="grid gap-4">
        {saved && (
          <Alert className="border-success/30 bg-success/10 text-success">
            <Check aria-hidden="true" />
            <AlertDescription className="text-success">Cambios guardados.</AlertDescription>
          </Alert>
        )}
        <Card>
          <CardContent>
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
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
