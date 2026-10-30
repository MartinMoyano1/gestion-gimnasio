import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test'

// Contextos abiertos por newPage; se cierran después de cada test para que no queden
// oyentes de Firestore/Auth vivos contra datos del emulador ya borrados.
const openContexts: BrowserContext[] = []

// Cada spec lo registra con test.afterEach(closeOpenContexts): un hook a nivel de módulo
// solo se registraría en el primer spec que importe este archivo.
export async function closeOpenContexts() {
  await Promise.all(openContexts.splice(0).map((context) => context.close()))
}

export async function clearEmulators() {
  await fetch('http://127.0.0.1:8085/emulator/v1/projects/demo-gimnasio/databases/(default)/documents', {
    method: 'DELETE',
  })
  await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-gimnasio/accounts', { method: 'DELETE' })
}

export async function newPage(
  browser: Browser,
  baseURL: string,
  viewport?: { width: number; height: number },
): Promise<Page> {
  const context = await browser.newContext({ baseURL, viewport })
  openContexts.push(context)
  return context.newPage()
}

export async function signUp(page: Page, name: string, email: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Registrate' }).click()
  await page.getByLabel('Nombre').fill(name)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Contraseña').fill('secret123')
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click()
}

export async function createGym(owner: Page) {
  await owner.getByRole('link', { name: 'Crear mi gimnasio' }).click()
  await owner.getByLabel('Nombre del gimnasio').fill('Gym Test')
  await owner.getByLabel('Cuota mensual').fill('20000')
  await owner.getByRole('button', { name: 'Crear gimnasio' }).click()
  await expect(owner.getByRole('heading', { name: 'Gym Test' })).toBeVisible()
}

export async function requestToJoin(student: Page, term = 'gym') {
  await student.getByRole('link', { name: 'Unirme a un gimnasio' }).click()
  await student.getByLabel('Buscar gimnasio').fill(term)
  await student.getByRole('button', { name: 'Pedir unirme' }).click()
  await expect(student.getByText('Esperando aprobación')).toBeVisible()
}
