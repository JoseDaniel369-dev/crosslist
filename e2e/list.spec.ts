import { expect, test } from '@playwright/test'
import { addByTyping, createHousehold, joinOnSecondDevice } from './helpers'

test.describe('Lista del hogar', () => {
  test.beforeEach(async ({ page }) => {
    await createHousehold(page)
  })

  test('añadir escribiendo, con sugerencias y agrupado por secciones', async ({ page }) => {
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

  test('pegar una lista de WhatsApp, con vista previa y sumando lo repetido', async ({ page }) => {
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

  test('editar cantidad, nota y sección; quitar y deshacer', async ({ page }) => {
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

  test('la lista llega al Modo Objetivo y se compra', async ({ page }) => {
    await addByTyping(page, 'leche')
    await addByTyping(page, 'tomates')
    await page
      .getByRole('navigation', { name: 'Principal' })
      .getByRole('link', { name: 'Comprar' })
      .click()
    // Frutas y verduras va antes que lácteos en el recorrido.
    await expect(page.locator('#objetivo')).toHaveText('Objetivo: Tomates')
    await page.getByRole('button', { name: 'Al carro' }).click()
    await expect(page.locator('#objetivo')).toHaveText('Objetivo: Leche')
  })
})

test('dos dispositivos comparten el hogar en tiempo real', async ({
  page,
  browser,
  baseURL,
  browserName,
}) => {
  // El WebKit de Playwright en Windows descarta peticiones POST del canal de Firestore contra el
  // emulador («Send failed since rewinding of the data stream failed») y, con carga, la lectura
  // única de la invitación falla. En Chromium sí es fiable. No es un fallo de la app.
  test.skip(browserName === 'webkit', 'WebKit en Windows pierde peticiones del emulador')
  test.setTimeout(90_000)
  await createHousehold(page, 'Ana', 'Casa')
  await addByTyping(page, 'leche')

  const { second, other } = await joinOnSecondDevice(page, browser, baseURL)

  // Luis ve lo que ya había y lo que añada Ana le llega sin recargar.
  await expect(second.getByRole('button', { name: /^Leche/ })).toBeVisible()
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Lista' })
    .click()
  await addByTyping(page, 'pan')
  await expect(second.getByRole('button', { name: /^Pan/ })).toBeVisible()

  // Y Ana ve a Luis entre los miembros.
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Ajustes' })
    .click()
  await expect(
    page.getByRole('list', { name: 'Miembros del hogar' }).getByText('Luis'),
  ).toBeVisible()
  await other.close()
})
