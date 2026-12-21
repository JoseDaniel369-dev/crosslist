import { expect, test } from '@playwright/test'
import { addByTyping, createHousehold, joinOnSecondDevice } from './helpers'

test.describe('Household list', () => {
  test.beforeEach(async ({ page }) => {
    await createHousehold(page)
  })

  test('add by typing, with suggestions and grouped by sections', async ({ page }) => {
    await expect(page.getByText('La lista está vacía')).toBeVisible()

    const field = page.getByLabel('Añadir un producto')
    await field.fill('lech')
    await page
      .getByRole('list', { name: 'Sugerencias' })
      .getByRole('button', { name: /^Leche/ })
      .first()
      .click()
    await addByTyping(page, '2 tomates')
    await addByTyping(page, 'detergente')

    await expect(page.getByRole('heading', { name: /^Frutas y verduras/ })).toBeVisible()
    await expect(page.getByRole('heading', { name: /^Lácteos y huevos/ })).toBeVisible()
    await expect(page.getByRole('heading', { name: /^Limpieza/ })).toBeVisible()
    await expect(page.getByText('× 2')).toBeVisible()
    await expect(page.getByText('La lista está vacía')).toBeHidden()
  })

  test('paste a WhatsApp list, with a preview and adding up repeated items', async ({ page }) => {
    await addByTyping(page, 'leche')
    await page.getByRole('button', { name: 'Pegar lista' }).click()
    await page
      .getByLabel(/Un producto por línea/)
      .fill('[12:01] Mamá: Lista:\n- 2 leches\n- plátanos 1 kg\n- papel higiénico, jabón de manos')
    await expect(page.getByText('Ya estaban: se suma la cantidad')).toBeVisible()
    await page.getByRole('button', { name: 'Añadir 4 productos' }).click()

    await expect(page.getByRole('heading', { name: 'Lista de la compra' })).toBeAttached()
    await expect(page.getByRole('button', { name: /^Leche/ })).toHaveCount(1)
    await expect(page.getByText('× 3')).toBeVisible()
    await expect(page.getByRole('heading', { name: /^Higiene/ })).toBeVisible()
  })

  test('edit quantity, note and section; remove and undo', async ({ page }) => {
    await addByTyping(page, 'plátanos')
    await page.getByRole('button', { name: /^Plátanos/ }).click()
    await page.getByRole('button', { name: 'Una unidad más' }).click()
    await page.getByLabel('Nota').fill('maduros')
    await page.getByLabel('Nota').press('Enter')
    await page.getByLabel('Sección del súper').selectOption('desayuno-dulces')
    await expect(page.getByRole('heading', { name: /^Desayuno/ })).toBeVisible()
    await expect(page.getByText('× 2 · maduros')).toBeVisible()

    await page.getByRole('button', { name: 'Quitar' }).click()
    await expect(page.getByRole('button', { name: /^Plátanos/ })).toHaveCount(0)
    await page
      .getByRole('region', { name: 'Avisos' })
      .getByRole('button', { name: 'Deshacer' })
      .click()
    await expect(page.getByRole('button', { name: /^Plátanos/ })).toHaveCount(1)
  })

  test('the list reaches target mode and gets bought', async ({ page }) => {
    await addByTyping(page, 'leche')
    await addByTyping(page, 'tomates')
    await page
      .getByRole('navigation', { name: 'Principal' })
      .getByRole('link', { name: 'Comprar' })
      .click()
    // Fruit and vegetables come before dairy on the route.
    await expect(page.locator('#objetivo')).toHaveText('Objetivo: Tomates')
    await page.getByRole('button', { name: 'Al carro' }).click()
    await expect(page.locator('#objetivo')).toHaveText('Objetivo: Leche')
  })
})

test('two devices share the household in real time', async ({
  page,
  browser,
  baseURL,
  browserName,
}) => {
  // Playwright's WebKit on Windows drops POST requests of the Firestore channel against the
  // emulator ("Send failed since rewinding of the data stream failed") and, under load, the single
  // read of the invite fails. Chromium is reliable. It is not an app bug.
  test.skip(browserName === 'webkit', 'WebKit en Windows pierde peticiones del emulador')
  test.setTimeout(90_000)
  await createHousehold(page, 'Ana', 'Casa')
  await addByTyping(page, 'leche')

  const { second, other } = await joinOnSecondDevice(page, browser, baseURL)

  // Luis sees what was already there, and what Ana adds reaches him without reloading.
  await expect(second.getByRole('button', { name: /^Leche/ })).toBeVisible()
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Lista' })
    .click()
  await addByTyping(page, 'pan')
  await expect(second.getByRole('button', { name: /^Pan/ })).toBeVisible()

  // And Ana sees Luis among the members.
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Ajustes' })
    .click()
  await expect(
    page.getByRole('list', { name: 'Miembros del hogar' }).getByText('Luis'),
  ).toBeVisible()
  await other.close()
})
