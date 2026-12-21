import { expect, test, type Page } from '@playwright/test'
import { addByTyping, createHousehold } from './helpers'

const nav = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name }).click()

const secciones = (page: Page) =>
  page.getByRole('list', { name: 'Orden de las secciones' }).getByRole('listitem')

const handle = (page: Page, seccion: string) =>
  page.getByRole('button', { name: new RegExp(`^Mover ${seccion}\\.`) })

test.describe('Store: section order', () => {
  // The store is created on the first trip to the server, and Playwright's WebKit on Windows loses
  // emulator requests («Send failed since rewinding of the data stream failed»).
  test.skip(
    ({ browserName }) => browserName === 'webkit',
    'WebKit en Windows pierde peticiones del emulador',
  )

  test.beforeEach(async ({ page }) => {
    await createHousehold(page)
    await addByTyping(page, 'leche')
    await addByTyping(page, 'tomates')
    await nav(page, 'Tiendas')
    await expect(secciones(page)).toHaveCount(12)
  })

  test('with the keyboard: ↑ moves the section and changes the route', async ({ page }) => {
    await expect(secciones(page).first()).toContainText('Frutas y verduras')
    const asa = handle(page, 'Lácteos y huevos')
    await asa.focus()
    for (let i = 0; i < 3; i++) await asa.press('ArrowUp')
    await expect(secciones(page).first()).toContainText('Lácteos y huevos')
    await expect(page.getByRole('status').filter({ hasText: 'posición 1 de 12' })).toBeAttached()
    // Focus stays on the handle to keep moving it.
    await expect(asa).toBeFocused()

    // In target mode, dairy now comes before fruit and vegetables.
    await nav(page, 'Comprar')
    await expect(page.locator('#objetivo')).toHaveText('Objetivo: Leche')
  })

  test('dragging with the pointer, and it persists after a reload', async ({ page }) => {
    const asa = (await handle(page, 'Panadería').boundingBox())!
    const fila = (await secciones(page).first().boundingBox())!
    const x = asa.x + asa.width / 2
    const y = asa.y + asa.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - fila.height * 0.6, { steps: 4 })
    await page.mouse.move(x, y - fila.height * 1.2, { steps: 4 })
    await page.mouse.up()

    await expect(secciones(page).first()).toContainText('Panadería')
    await expect(secciones(page).nth(1)).toContainText('Frutas y verduras')

    await page.reload()
    await expect(secciones(page).first()).toContainText('Panadería')
  })

  test('a drag that returns to the same place changes nothing', async ({ page }) => {
    const asa = (await handle(page, 'Despensa').boundingBox())!
    const x = asa.x + asa.width / 2
    const y = asa.y + asa.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + 20, { steps: 3 })
    await page.mouse.up()
    await expect(secciones(page).nth(4)).toContainText('Despensa')
  })

  test('without dragging: tap the handle and move with Subir and Bajar', async ({ page }) => {
    await handle(page, 'Panadería').click()
    await expect(page.getByText('Mover «Panadería»')).toBeVisible()
    await page.getByRole('button', { name: 'Subir' }).click()
    await expect(secciones(page).first()).toContainText('Panadería')
    await expect(page.getByRole('button', { name: 'Subir' })).toBeDisabled()
    await page.getByRole('button', { name: 'Bajar' }).click()
    await expect(secciones(page).nth(1)).toContainText('Panadería')
    await page.getByRole('button', { name: 'Listo' }).click()
    await expect(page.getByText('Mover «Panadería»')).toHaveCount(0)
  })

  test('reset restores the default order', async ({ page }) => {
    const restablecer = page.getByRole('button', { name: 'Orden habitual de un súper' })
    await expect(restablecer).toBeDisabled()
    await handle(page, 'Bebidas').press('ArrowUp')
    await expect(restablecer).toBeEnabled()
    await restablecer.click()
    await expect(secciones(page).nth(6)).toContainText('Bebidas')
    await expect(restablecer).toBeDisabled()
  })

  test('reset can be undone', async ({ page }) => {
    const restablecer = page.getByRole('button', { name: 'Orden habitual de un súper' })
    await handle(page, 'Bebidas').press('ArrowUp')
    await expect(secciones(page).nth(5)).toContainText('Bebidas')
    await restablecer.click()
    await expect(secciones(page).nth(6)).toContainText('Bebidas')
    await page
      .getByRole('region', { name: 'Avisos' })
      .getByRole('button', { name: 'Deshacer' })
      .click()
    await expect(secciones(page).nth(5)).toContainText('Bebidas')
    await expect(restablecer).toBeEnabled()
  })

  test('renaming the store shows in target mode', async ({ page }) => {
    const campo = page.getByLabel('Nombre de la tienda')
    await campo.fill('Mercadona de casa')
    await campo.press('Enter')
    await nav(page, 'Comprar')
    // Wait for the screen: in Stores the name also appears (picker and text) and would clash.
    await expect(page.locator('#objetivo')).toBeVisible()
    await expect(page.getByText('Mercadona de casa')).toBeVisible()
  })
})
