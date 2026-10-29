import { expect, test, type Browser, type Page } from '@playwright/test'

async function clearEmulators() {
  await fetch('http://127.0.0.1:8085/emulator/v1/projects/demo-gimnasio/databases/(default)/documents', {
    method: 'DELETE',
  })
  await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-gimnasio/accounts', { method: 'DELETE' })
}

async function newPage(browser: Browser, baseURL: string): Promise<Page> {
  const context = await browser.newContext({ baseURL })
  return context.newPage()
}

async function signUp(page: Page, name: string, email: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Registrate' }).click()
  await page.getByLabel('Nombre').fill(name)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Contraseña').fill('secret123')
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click()
}

async function createGym(owner: Page) {
  await owner.getByRole('link', { name: 'Crear mi gimnasio' }).click()
  await owner.getByLabel('Nombre del gimnasio').fill('Gym Test')
  await owner.getByLabel('Cuota mensual').fill('20000')
  await owner.getByRole('button', { name: 'Crear gimnasio' }).click()
  await expect(owner.getByRole('heading', { name: 'Gym Test' })).toBeVisible()
}

async function requestToJoin(student: Page) {
  await student.getByRole('link', { name: 'Unirme a un gimnasio' }).click()
  await student.getByLabel('Buscar gimnasio').fill('gym')
  await student.getByRole('button', { name: 'Pedir unirme' }).click()
  await expect(student.getByText('Esperando aprobación')).toBeVisible()
}

test.beforeEach(async () => {
  await clearEmulators()
})

test('el alumno pide unirse, el dueño lo acepta y el alumno entra', async ({ browser, baseURL }) => {
  const owner = await newPage(browser, baseURL!)
  const student = await newPage(browser, baseURL!)

  await signUp(owner, 'Dueño Uno', 'dueno@test.com')
  await createGym(owner)

  await signUp(student, 'Alumna Uno', 'alumna@test.com')
  await requestToJoin(student)

  await owner.getByRole('navigation', { name: 'Panel del dueño' }).getByRole('link', { name: /Solicitudes/ }).click()
  await expect(owner.getByText('Alumna Uno')).toBeVisible()
  await owner.getByRole('button', { name: 'Aceptar' }).click()
  await expect(owner.getByText('No hay solicitudes pendientes.')).toBeVisible()

  await expect(student.getByText('Hola, Alumna Uno')).toBeVisible()
})

test('el dueño rechaza la solicitud y el alumno ve el rechazo', async ({ browser, baseURL }) => {
  const owner = await newPage(browser, baseURL!)
  const student = await newPage(browser, baseURL!)

  await signUp(owner, 'Dueño Dos', 'dueno2@test.com')
  await createGym(owner)

  await signUp(student, 'Alumno Dos', 'alumno2@test.com')
  await requestToJoin(student)

  await owner.getByRole('navigation', { name: 'Panel del dueño' }).getByRole('link', { name: /Solicitudes/ }).click()
  await owner.getByRole('button', { name: 'Rechazar' }).click()

  await expect(student.getByText('Solicitud rechazada')).toBeVisible()
})
