import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Alert, AlertDescription } from './alert'
import { Badge } from './badge'
import { Button } from './button'
import { Input } from './input'
import { Skeleton } from './skeleton'

describe('componentes base', () => {
  test('el botón por defecto mide 44 px y usa la tipografía de marca', () => {
    render(<Button>Aceptar</Button>)
    const button = screen.getByRole('button', { name: 'Aceptar' })
    expect(button).toHaveClass('h-11', 'display-button', 'bg-primary')
  })

  test('el botón grande mide 48 px y el de ícono 44 px', () => {
    render(
      <>
        <Button size="lg">Grande</Button>
        <Button size="icon" aria-label="Ícono">
          +
        </Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Grande' })).toHaveClass('h-12')
    expect(screen.getByRole('button', { name: 'Ícono' })).toHaveClass('size-11')
  })

  test('la variante link no usa la tipografía de botón', () => {
    render(<Button variant="link">Más info</Button>)
    expect(screen.getByRole('button', { name: 'Más info' })).not.toHaveClass('display-button')
  })

  test('el badge success usa el color de éxito y el solid el primario', () => {
    render(
      <>
        <Badge variant="success">Activo</Badge>
        <Badge variant="solid">3</Badge>
      </>,
    )
    expect(screen.getByText('Activo')).toHaveClass('text-success')
    expect(screen.getByText('3')).toHaveClass('bg-primary')
  })

  test('el campo mide 48 px y usa texto de 16 px (sin zoom en iOS)', () => {
    render(<Input aria-label="Campo" />)
    expect(screen.getByLabelText('Campo')).toHaveClass('h-12', 'text-base')
  })

  test('el esqueleto está oculto para lectores de pantalla', () => {
    const { container } = render(<Skeleton className="h-4" />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.firstElementChild).toHaveAttribute('data-slot', 'skeleton')
  })

  test('la alerta destructiva tiene rol alert y color de error', () => {
    render(
      <Alert variant="destructive">
        <AlertDescription>No pudimos guardar.</AlertDescription>
      </Alert>,
    )
    expect(screen.getByRole('alert')).toHaveClass('text-destructive')
  })
})
