import type { MemberStatus } from '@/lib/types'

export const MEMBER_STATUS_LABEL: Record<MemberStatus, string> = {
  pending: 'Pendiente',
  active: 'Activo',
  rejected: 'Rechazado',
  inactive: 'Inactivo',
}
