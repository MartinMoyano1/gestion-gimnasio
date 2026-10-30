import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Avatar } from './Avatar'

describe('Avatar', () => {
  test('muestra las iniciales y es decorativo', () => {
    render(<Avatar name="Lucía Pérez" />)
    const avatar = screen.getByText('LP')
    expect(avatar).toHaveAttribute('aria-hidden', 'true')
  })

  test('aplica el color del nombre', () => {
    render(<Avatar name="Lucía Pérez" />)
    const avatar = screen.getByText('LP')
    expect(avatar.style.color).not.toBe('')
    expect(avatar.style.backgroundColor).not.toBe('')
  })

  test('el tamaño lg es más grande que el md', () => {
    render(
      <>
        <Avatar name="Ana Gómez" size="md" />
        <Avatar name="Beto Ruiz" size="lg" />
      </>,
    )
    expect(screen.getByText('AG')).toHaveClass('size-10')
    expect(screen.getByText('BR')).toHaveClass('size-14')
  })
})
