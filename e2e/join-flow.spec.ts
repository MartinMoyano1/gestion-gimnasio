import { expect, test } from '@playwright/test'
import { clearEmulators, closeOpenContexts, createGym, newPage, requestToJoin, signUp } from './helpers'

test.beforeEach(async () => {
  await clearEmulators()
})

test.afterEach(closeOpenContexts)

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
