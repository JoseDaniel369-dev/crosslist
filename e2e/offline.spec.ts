import { expect, test } from '@playwright/test'
import { addByTyping, createHousehold, joinOnSecondDevice } from './helpers'

test('sin conexión la compra se pone en cola y no se pierde si otro miembro borró un producto', async ({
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
  await addByTyping(page, 'pan')
  await addByTyping(page, 'tomates')
  const { second: luis, other } = await joinOnSecondDevice(page, browser, baseURL)
  await expect(luis.getByRole('button', { name: /^Tomates/ })).toBeVisible()
  await expect(luis.getByRole('button', { name: /^Pan/ })).toBeVisible()

  // Luis se queda sin cobertura en el súper y hace toda la compra.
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

  // Mientras tanto, Ana (con red) quita el pan de la lista.
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Lista' })
    .click()
  await page.getByRole('button', { name: /^Pan/ }).click()
  await page.getByRole('button', { name: 'Quitar' }).click()
  await expect(page.getByRole('button', { name: /^Pan/ })).toHaveCount(0)

  // Vuelve la cobertura: se envía todo lo pendiente. El pan ya no existe, pero la compra
  // (tomates y leche) se guarda igualmente y sale de la lista de Ana.
  await other.setOffline(false)
  await expect(page.getByText('La lista está vacía')).toBeVisible({ timeout: 60_000 })
  await other.close()
})
