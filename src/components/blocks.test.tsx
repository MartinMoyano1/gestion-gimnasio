import { render, screen } from '@testing-library/react'
import { Inbox } from 'lucide-react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, test } from 'vitest'
import { EmptyState } from './EmptyState'
import { Logo, LogoMark } from './Logo'
import { PageHeader } from './PageHeader'
import { StatTile } from './StatTile'

describe('PageHeader', () => {
  test('el título es el único h1 y el sobretítulo es texto común', () => {
    render(<PageHeader eyebrow="Hola, Martín" title="Fuerza Total" description="Resumen del día" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Fuerza Total' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading')).toHaveLength(1)
    expect(screen.getByText('Hola, Martín')).toBeInTheDocument()
    expect(screen.getByText('Resumen del día')).toBeInTheDocument()
  })

  test('muestra la acción opcional', () => {
    render(<PageHeader title="Alumnos" action={<button>Nuevo</button>} />)
    expect(screen.getByRole('button', { name: 'Nuevo' })).toBeInTheDocument()
  })
})

describe('StatTile', () => {
  test('con "to" es un enlace con el valor y la etiqueta', () => {
    render(
      <MemoryRouter>
        <StatTile to="/admin/solicitudes" icon={Inbox} value={3} label="Solicitudes pendientes" />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: /Solicitudes pendientes/ })
    expect(link).toHaveAttribute('href', '/admin/solicitudes')
    expect(link).toHaveTextContent('3')
  })

  test('sin "to" no es un enlace', () => {
    render(<StatTile icon={Inbox} value={42} label="Alumnos activos" />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
  })

  test('con value null muestra un esqueleto y no un número', () => {
    const { container } = render(<StatTile icon={Inbox} value={null} label="Alumnos activos" />)
    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()
  })
})

describe('EmptyState', () => {
  test('muestra el mensaje y la acción', () => {
    render(<EmptyState icon={Inbox} message="No hay solicitudes pendientes." action={<button>Actualizar</button>} />)
    expect(screen.getByText('No hay solicitudes pendientes.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Actualizar' })).toBeInTheDocument()
  })
})

describe('Logo', () => {
  test('la marca es decorativa y el texto no es un encabezado', () => {
    const { container } = render(
      <>
        <LogoMark />
        <Logo />
      </>,
    )
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText(/Gestión/)).toBeInTheDocument()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })
})
