import { House, Inbox, SlidersHorizontal, Users, type LucideIcon } from 'lucide-react'
import type { HomeTarget } from '@/lib/home'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  badge?: number
}

export interface NavConfig {
  label: string
  items: NavItem[]
}

// Una sola fuente de verdad para la barra inferior (celular) y el menú lateral (compu).
// Los Planes 2 y 3 agregan entradas acá.
export function navFor(kind: HomeTarget['kind'], counts: { pending: number }): NavConfig | null {
  switch (kind) {
    case 'owner':
      return {
        label: 'Panel del dueño',
        items: [
          { to: '/admin', label: 'Panel', icon: House, end: true },
          { to: '/admin/solicitudes', label: 'Solicitudes', icon: Inbox, badge: counts.pending },
          { to: '/admin/alumnos', label: 'Alumnos', icon: Users },
          { to: '/admin/configuracion', label: 'Ajustes', icon: SlidersHorizontal },
        ],
      }
    case 'member':
      return {
        label: 'Menú principal',
        items: [{ to: '/alumno', label: 'Inicio', icon: House, end: true }],
      }
    default:
      return null
  }
}
