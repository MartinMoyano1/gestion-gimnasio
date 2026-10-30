import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { clearEmulators, closeOpenContexts, newPage, signUp } from './helpers'

const SIZES = [
  { name: 'celu', width: 390, height: 844 },
  { name: 'compu', width: 1280, height: 800 },
] as const

const OUT = path.resolve('.superpowers', 'ui-shots')

test.afterEach(closeOpenContexts)

for (const size of SIZES) {
  test(`capturas de la interfaz (${size.name})`, async ({ browser, baseURL }) => {
    await clearEmulators()
    const dir = path.join(OUT, size.name)
    mkdirSync(dir, { recursive: true })
    const viewport = { width: size.width, height: size.height }

    async function shot(page: Page, name: string) {
      await page.waitForTimeout(500) // deja terminar las animaciones de entrada
      await page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: true })
    }

    const owner = await newPage(browser, baseURL!, viewport)
    const student = await newPage(browser, baseURL!, viewport)

    await owner.goto('/')
    await shot(owner, '01-login')
    await owner.getByRole('button', { name: 'Registrate' }).click()
    await shot(owner, '02-registro')

    await signUp(owner, 'Martín Dueño', `dueno-${size.name}@test.com`)
    await expect(owner.getByRole('link', { name: 'Crear mi gimnasio' })).toBeVisible()
    await shot(owner, '03-empezar')

    await owner.getByRole('link', { name: 'Crear mi gimnasio' }).click()
    await owner.getByLabel('Nombre del gimnasio').fill('Fuerza Total')
    await owner.getByLabel('Cuota mensual').fill('20000')
    await shot(owner, '04-crear-gimnasio')
    await owner.getByRole('button', { name: 'Crear gimnasio' }).click()
    await expect(owner.getByRole('heading', { name: 'Fuerza Total' })).toBeVisible()
    await shot(owner, '05-panel-vacio')

    await signUp(student, 'Lucía Pérez', `alumna-${size.name}@test.com`)
    await student.getByRole('link', { name: 'Unirme a un gimnasio' }).click()
    await expect(student.getByLabel('Buscar gimnasio')).toBeVisible()
    await shot(student, '06-buscar-gimnasio')
    await student.getByLabel('Buscar gimnasio').fill('fuerza')
    await expect(student.getByRole('button', { name: 'Pedir unirme' })).toBeVisible()
    await shot(student, '07-resultados')
    await student.getByRole('button', { name: 'Pedir unirme' }).click()
    await expect(student.getByText('Esperando aprobación')).toBeVisible()
    await shot(student, '08-esperando')

    const nav = owner.getByRole('navigation', { name: 'Panel del dueño' })
    // TODO: la insignia de Solicitudes no se actualiza sola (verificado con la nueva navegación: sigue
    // sin aparecer sin recargar). Sospecha: useGymMembers no reintenta si el onSnapshot falla al montar.
    // Es un tema de datos, fuera del alcance del rediseño; al recargar la insignia aparece.
    await owner.reload()
    await expect(nav.getByRole('link', { name: /Solicitudes/ })).toContainText('1')
    await shot(owner, '09-panel-con-solicitud')
    await nav.getByRole('link', { name: /Solicitudes/ }).click()
    await expect(owner.getByText('Lucía Pérez')).toBeVisible()
    await shot(owner, '10-solicitudes')
    await owner.getByRole('button', { name: 'Aceptar' }).click()
    await expect(owner.getByText('No hay solicitudes pendientes.')).toBeVisible()
    await shot(owner, '11-solicitudes-vacio')
    await nav.getByRole('link', { name: 'Alumnos' }).click()
    await expect(owner.getByText('Lucía Pérez')).toBeVisible()
    await shot(owner, '12-alumnos')
    await nav.getByRole('link', { name: 'Ajustes' }).click()
    await expect(owner.getByLabel('Nombre del gimnasio')).toBeVisible()
    await shot(owner, '13-ajustes')

    await expect(student.getByText('Hola, Lucía Pérez')).toBeVisible()
    await shot(student, '14-inicio-alumno')
  })
}
