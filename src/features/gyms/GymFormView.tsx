import { useState, type FormEvent } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { parseGymForm, type GymFormErrors, type GymFormInput, type GymFormValue } from './gymForm'

interface GymFormProps {
  initial: GymFormInput
  submitLabel: string
  onSubmit: (value: GymFormValue) => Promise<void>
}

export function GymForm({ initial, submitLabel, onSubmit }: GymFormProps) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<GymFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const set = (field: keyof GymFormInput) => (e: { target: { value: string } }) =>
    setValues((prev) => ({ ...prev, [field]: e.target.value }))

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const result = parseGymForm(values)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    setFormError(null)
    setBusy(true)
    try {
      await onSubmit(result.value)
    } catch (error) {
      console.error(error)
      setFormError('No pudimos guardar los cambios. Intentá de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="gym-name">Nombre del gimnasio</Label>
        <Input id="gym-name" value={values.name} onChange={set('name')} aria-invalid={!!errors.name} />
        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="gym-fee">Cuota mensual (ARS)</Label>
        <Input
          id="gym-fee"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={values.monthlyFee}
          onChange={set('monthlyFee')}
          aria-invalid={!!errors.monthlyFee}
        />
        {errors.monthlyFee && <p className="text-sm text-destructive">{errors.monthlyFee}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="gym-reminder">Días de aviso antes del vencimiento</Label>
        <Input
          id="gym-reminder"
          type="number"
          inputMode="numeric"
          min={0}
          max={30}
          value={values.reminderDays}
          onChange={set('reminderDays')}
          aria-invalid={!!errors.reminderDays}
        />
        {errors.reminderDays && <p className="text-sm text-destructive">{errors.reminderDays}</p>}
      </div>
      {formError && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={busy}>
        {submitLabel}
      </Button>
    </form>
  )
}
