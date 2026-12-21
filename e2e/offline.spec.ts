import { expect, test } from '@playwright/test'
import { addByTyping, createHousehold, joinOnSecondDevice } from './helpers'

test('offline the trip is queued and not lost if another member deleted a product', async ({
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
  await addByTyping(page, 'pan')
  await addByTyping(page, 'tomates')
  const { second: luis, other } = await joinOnSecondDevice(page, browser, baseURL)
  await expect(luis.getByRole('button', { name: /^Tomates/ })).toBeVisible()
  await expect(luis.getByRole('button', { name: /^Pan/ })).toBeVisible()

  // Luis loses coverage in the supermarket and does the whole trip.
  await other.setOffline(true)
  await luis
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Comprar' })
    .click()
  await expect(luis.locator('#objetivo')).toHaveText('Objetivo: Tomates')
  await luis.getByRole('button', { name: 'Al carro' }).click()
  await expect(luis.locator('#objetivo')).toHaveText('Objetivo: Pan')
  await luis.getByRole('button', { name: 'No hay' }).click()
  await expect(luis.locator('#objetivo')).toHaveText('Objetivo: Leche')
  await luis.getByRole('button', { name: 'Al carro' }).click()
  await luis.getByRole('button', { name: 'Terminar compra' }).click()

  // Meanwhile Ana (online) removes the bread from the list.
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Lista' })
    .click()
  await page.getByRole('button', { name: /^Pan/ }).click()
  await page.getByRole('button', { name: 'Quitar' }).click()
  await expect(page.getByRole('button', { name: /^Pan/ })).toHaveCount(0)

  // Coverage comes back: everything pending is sent. The bread no longer exists, but the trip
  // (tomatoes and milk) is saved anyway and leaves Ana's list.
  await other.setOffline(false)
  await expect(page.getByText('La lista está vacía')).toBeVisible({ timeout: 60_000 })
  await other.close()
})
