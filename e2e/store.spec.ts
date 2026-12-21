import { expect, test, type Page } from '@playwright/test'
import { addByTyping, createHousehold } from './helpers'

const nav = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name }).click()

const secciones = (page: Page) =>
  page.getByRole('list', { name: 'Orden de las secciones' }).getByRole('listitem')

const handle = (page: Page, seccion: string) =>
  page.getByRole('button', { name: new RegExp(`^Mover ${seccion}\\.`) })

test.describe('Tienda: orden de las secciones', () => {
  // La tienda se crea en el primer viaje al servidor, y el WebKit de Playwright en Windows pierde
  // peticiones del emulador («Send failed since rewinding of the data stream failed»).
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

  test('con el teclado: ↑ mueve la sección y cambia el recorrido', async ({ page }) => {
    await expect(secciones(page).first()).toContainText('Frutas y verduras')
    const asa = handle(page, 'Lácteos y huevos')
    await asa.focus()
    for (let i = 0; i < 3; i++) await asa.press('ArrowUp')
    await expect(secciones(page).first()).toContainText('Lácteos y huevos')
    await expect(page.getByRole('status').filter({ hasText: 'posición 1 de 12' })).toBeAttached()
    // El foco se queda en el asa para seguir moviéndola.
    await expect(asa).toBeFocused()

    // En el Modo Objetivo, lácteos pasa a ir antes que frutas y verduras.
    await nav(page, 'Comprar')
    await expect(page.locator('#objetivo')).toHaveText('Objetivo: Leche')
  })

  test('arrastrando con el puntero y se conserva al recargar', async ({ page }) => {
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

  test('un arrastre que vuelve al mismo sitio no cambia nada', async ({ page }) => {
    const asa = (await handle(page, 'Despensa').boundingBox())!
    const x = asa.x + asa.width / 2
    const y = asa.y + asa.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + 20, { steps: 3 })
    await page.mouse.up()
    await expect(secciones(page).nth(4)).toContainText('Despensa')
  })

  test('sin arrastrar: tocar el asa y mover con Subir y Bajar', async ({ page }) => {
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

  test('restablecer deja el orden habitual', async ({ page }) => {
    const restablecer = page.getByRole('button', { name: 'Orden habitual de un súper' })
    await expect(restablecer).toBeDisabled()
    await handle(page, 'Bebidas').press('ArrowUp')
    await expect(restablecer).toBeEnabled()
    await restablecer.click()
    await expect(secciones(page).nth(6)).toContainText('Bebidas')
    await expect(restablecer).toBeDisabled()
  })

  test('restablecer se puede deshacer', async ({ page }) => {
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

  test('renombrar la tienda se ve en el Modo Objetivo', async ({ page }) => {
    const campo = page.getByLabel('Nombre de la tienda')
    await campo.fill('Mercadona de casa')
    await campo.press('Enter')
    await nav(page, 'Comprar')
    // Esperar a la pantalla: en Tiendas el nombre también sale (selector y texto) y chocaría.
    await expect(page.locator('#objetivo')).toBeVisible()
    await expect(page.getByText('Mercadona de casa')).toBeVisible()
  })
})
