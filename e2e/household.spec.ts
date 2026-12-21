import { expect, test } from '@playwright/test'
import { addByTyping, createHousehold, joinOnSecondDevice } from './helpers'

const ajustes = (page: import('@playwright/test').Page) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Ajustes' }).click()

test('quien está solo en el hogar no puede salir y se le explica por qué', async ({ page }) => {
  await createHousehold(page)
  await ajustes(page)
  await expect(page.getByText('Eres la única persona de este hogar')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Salir del hogar' })).toHaveCount(0)
  await expect(page.getByText('Los enlaces de invitación valen 7 días.')).toBeVisible()
})

test('un miembro sale del hogar: pide confirmación, se va y los demás dejan de verlo', async ({
  page,
  browser,
  baseURL,
  browserName,
}) => {
  // Dos contextos contra el emulador: en WebKit de Windows se pierden peticiones (ver list.spec.ts).
  test.skip(browserName === 'webkit', 'WebKit en Windows pierde peticiones del emulador')
  test.setTimeout(120_000)

  await createHousehold(page, 'Ana', 'Casa')
  await addByTyping(page, 'leche')
  const { second: luis, other } = await joinOnSecondDevice(page, browser, baseURL, 'Luis')

  await ajustes(luis)
  await expect(
    luis.getByRole('list', { name: 'Miembros del hogar' }).getByText('Ana'),
  ).toBeVisible()
  await luis.getByRole('button', { name: 'Salir del hogar' }).click()

  // Cancelar no hace nada.
  await luis.getByRole('button', { name: 'Cancelar' }).click()
  await expect(luis.getByRole('button', { name: 'Salir del hogar' })).toBeVisible()

  await luis.getByRole('button', { name: 'Salir del hogar' }).click()
  await expect(luis.getByText('¿Salir de «Casa»?')).toBeVisible()
  await luis.getByRole('button', { name: 'Sí, salir' }).click()
  await expect(luis).toHaveURL(/\/bienvenida$/, { timeout: 30_000 })

  // Ana sigue con su lista y ya no ve a Luis entre los miembros.
  await ajustes(page)
  await expect(
    page.getByRole('list', { name: 'Miembros del hogar' }).getByText('Luis'),
  ).toHaveCount(0, { timeout: 30_000 })
  await expect(
    page.getByRole('list', { name: 'Miembros del hogar' }).getByText('Ana'),
  ).toBeVisible()
  await other.close()
})
