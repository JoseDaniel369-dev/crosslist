import { expect, test } from '@playwright/test'
import { addByTyping, createHousehold, joinOnSecondDevice } from './helpers'

const ajustes = (page: import('@playwright/test').Page) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Ajustes' }).click()

test('whoever is alone in the household cannot leave and is told why', async ({ page }) => {
  await createHousehold(page)
  await ajustes(page)
  await expect(page.getByText('Eres la única persona de este hogar')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Salir del hogar' })).toHaveCount(0)
  await expect(page.getByText('Los enlaces de invitación valen 7 días.')).toBeVisible()
})

test('a member leaves the household: confirmation, they leave and the others stop seeing them', async ({
  page,
  browser,
  baseURL,
  browserName,
}) => {
  // Two contexts against the emulator: WebKit on Windows loses requests (see list.spec.ts).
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

  // Cancelling does nothing.
  await luis.getByRole('button', { name: 'Cancelar' }).click()
  await expect(luis.getByRole('button', { name: 'Salir del hogar' })).toBeVisible()

  await luis.getByRole('button', { name: 'Salir del hogar' }).click()
  await expect(luis.getByText('¿Salir de «Casa»?')).toBeVisible()
  await luis.getByRole('button', { name: 'Sí, salir' }).click()
  await expect(luis).toHaveURL(/\/bienvenida$/, { timeout: 30_000 })

  // Ana keeps her list and no longer sees Luis among the members.
  await ajustes(page)
  await expect(
    page.getByRole('list', { name: 'Miembros del hogar' }).getByText('Luis'),
  ).toHaveCount(0, { timeout: 30_000 })
  await expect(
    page.getByRole('list', { name: 'Miembros del hogar' }).getByText('Ana'),
  ).toBeVisible()
  await other.close()
})
