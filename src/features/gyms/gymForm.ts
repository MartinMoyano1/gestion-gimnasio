export interface GymFormInput {
  name: string
  monthlyFee: string
  reminderDays: string
}

export interface GymFormValue {
  name: string
  monthlyFee: number
  reminderDays: number
}

export type GymFormErrors = Partial<Record<keyof GymFormInput, string>>

export type GymFormResult = { ok: true; value: GymFormValue } | { ok: false; errors: GymFormErrors }

function toNumber(text: string): number {
  const trimmed = text.trim()
  return trimmed === '' ? NaN : Number(trimmed)
}

export function parseGymForm(input: GymFormInput): GymFormResult {
  const errors: GymFormErrors = {}

  const name = input.name.trim()
  if (name.length < 2 || name.length > 60) {
    errors.name = 'El nombre debe tener entre 2 y 60 caracteres.'
  }

  const monthlyFee = toNumber(input.monthlyFee)
  if (!Number.isFinite(monthlyFee) || monthlyFee < 0 || monthlyFee > 10_000_000) {
    errors.monthlyFee = 'Ingresá un monto válido (entre 0 y 10.000.000).'
  }

  const reminderDays = toNumber(input.reminderDays)
  if (!Number.isInteger(reminderDays) || reminderDays < 0 || reminderDays > 30) {
    errors.reminderDays = 'Ingresá un número entero de días entre 0 y 30.'
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return { ok: true, value: { name, monthlyFee, reminderDays } }
}
