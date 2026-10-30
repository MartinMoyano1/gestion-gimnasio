import { expect, test, type Locator } from '@playwright/test'
import { clearEmulators, closeOpenContexts, createGym, newPage, signUp } from './helpers'

const MOBILE = { width: 390, height: 844 }

async function expectTouchTarget(locator: Locator, label: string) {
  await expect(locator, `${label}: visible`).toBeVisible()
  const box = await locator.boundingBox()
  expect(box, `${label}: sin caja`).not.toBeNull()
  expect(box!.height, `${label}: alto en px`).toBeGreaterThanOrEqual(44)
}

test.beforeEach(async () => {
  await clearEmulators()
})

test.afterEach(closeOpenContexts)

test('los controles principales miden 44 px o más de alto en el celular', async ({ browser, baseURL }) => {
  const page = await newPage(browser, baseURL!, MOBILE)

  await page.goto('/')
  await expectTouchTarget(page.getByRole('button', { name: 'Continuar con Google' }), 'Continuar con Google')
  await expectTouchTarget(page.getByRole('button', { name: 'Ingresar', exact: true }), 'Ingresar')
  await expectTouchTarget(page.getByRole('button', { name: 'Registrate' }), 'Registrate')

  await signUp(page, 'Dueño Táctil', 'tactil@test.com')
  await expectTouchTarget(page.getByRole('link', { name: 'Crear mi gimnasio' }), 'Crear mi gimnasio')
  await expectTouchTarget(page.getByRole('link', { name: 'Unirme a un gimnasio' }), 'Unirme a un gimnasio')

  await createGym(page)
  const nav = page.getByRole('navigation', { name: 'Panel del dueño' })
  for (const label of ['Panel', 'Solicitudes', 'Alumnos', 'Ajustes']) {
    await expectTouchTarget(nav.getByRole('link', { name: label }), `Navegación: ${label}`)
  }
})
