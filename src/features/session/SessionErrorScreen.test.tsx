import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { SessionErrorScreen } from './SessionErrorScreen'

describe('SessionErrorScreen', () => {
  test('muestra una alerta con el mensaje de error', () => {
    render(<SessionErrorScreen onRetry={() => {}} />)
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar tus datos')
  })

  test('al tocar "Reintentar" llama a onRetry una vez', async () => {
    const onRetry = vi.fn()
    render(<SessionErrorScreen onRetry={onRetry} />)
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
