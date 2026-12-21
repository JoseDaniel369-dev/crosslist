import { expect, test, type Page } from '@playwright/test'
import { addByTyping, createHousehold } from './helpers'

// Chromium is enough: overflow does not depend on the engine.
test.skip(({ browserName }) => browserName === 'webkit')

const LONG = 'Supercalifragilisticoespialidosoxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'
const WIDTHS = [320, 390, 560, 768]

/** Pixels the page scrolls sideways: must be 0. */
async function sideways(page: Page): Promise<number> {
  return page.evaluate<number>(
    'document.documentElement.scrollWidth - document.documentElement.clientWidth',
  )
}

async function goToShop(page: Page) {
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Comprar' })
    .click()
}

test.describe('no overflow with a long name that cannot be broken', () => {
  for (const width of WIDTHS) {
    test(`list, shopping list, detail and paste fit at ${width}px`, async ({ page }) => {
      test.setTimeout(90_000)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height: 900 })
      await createHousehold(page)
      await addByTyping(page, LONG)
      await addByTyping(page, 'leche')
      await expect(page.getByRole('button', { name: /^leche/i })).toBeVisible()
      await expect(page.getByRole('button', { name: /^Supercali/ })).toBeVisible()

      expect(await sideways(page), 'Lista').toBe(0)

      await goToShop(page)
      await page.getByRole('button', { name: 'Ver la lista completa' }).click()
      expect(await sideways(page), 'Lista completa del Modo Objetivo').toBe(0)

      // Finish the trip to get a detail with the long name.
      await page.goto('/comprar')
      const progress = page.getByText(/^\d+ de \d+/).first()
      await expect(progress).toHaveText(/^0 de [1-9]/)
      for (let i = 1; i <= 2; i++) {
        await expect(async () => {
          await page.getByRole('button', { name: 'Al carro' }).click({ timeout: 3000 })
          await expect(progress).toHaveText(new RegExp(`^${i} de`), { timeout: 3000 })
        }).toPass({ timeout: 20_000 })
      }
      // The undo toast (with the long name) also fits in the width.
      const toast = page.getByRole('region', { name: 'Avisos' }).locator('[data-sonner-toast]')
      await expect(toast.first()).toBeVisible()
      const box = await toast.first().boundingBox()
      expect(box).not.toBeNull()
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 0.5)

      await page.getByRole('button', { name: 'Terminar compra' }).click()
      await expect(page.getByRole('heading', { name: 'Compra terminada' })).toBeAttached()
      await page.getByRole('link', { name: 'Volver a la lista' }).click()
      await page
        .getByRole('navigation', { name: 'Principal' })
        .getByRole('link', { name: 'Historial' })
        .click()
      await page
        .getByRole('link', { name: /productos/ })
        .first()
        .click({ timeout: 40_000 })
      await expect(page.getByRole('heading', { name: /Comprado/ })).toBeVisible()
      expect(await sideways(page), 'Detalle de la compra').toBe(0)
    })

    test(`share to the app fits at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height: 900 })
      await createHousehold(page)
      await page.goto(`/compartir?text=${encodeURIComponent(`leche\n${LONG}`)}`)
      await expect(page.getByText('leche').first()).toBeVisible()
      expect(await sideways(page), 'Compartir a CrossList').toBe(0)
    })
  }
})

// Viewport audit of 21/12: each block guards against a bug that was seen in the browser.
const LONG_STORE = 'Hipermercado del Centro Comercial La Gavia'

async function addLongStore(page: Page) {
  const nav = page.getByRole('navigation', { name: 'Principal' })
  await nav.getByRole('link', { name: 'Tiendas' }).click()
  const field = page.getByLabel('Nombre de la nueva tienda')
  await field.fill(LONG_STORE)
  await field.press('Enter')
  await expect(page.getByRole('heading', { name: /Orden del recorrido/ })).toBeVisible()
}

test.describe('viewport audit', () => {
  // The long store name squashed the «Tienda» label letter by letter and overflowed 29 px at 320 px.
  for (const width of [320, 400]) {
    test(`summary and detail with a long store name fit at ${width}px`, async ({ page }) => {
      test.setTimeout(90_000)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height: 900 })
      await createHousehold(page)
      await addLongStore(page)
      await page
        .getByRole('navigation', { name: 'Principal' })
        .getByRole('link', { name: 'Lista' })
        .click()
      await addByTyping(page, 'pan')
      await goToShop(page)
      const progress = page.getByText(/^\d+ de \d+/).first()
      await expect(progress).toHaveText(/^0 de 1/)
      await expect(async () => {
        await page.getByRole('button', { name: 'Al carro' }).click({ timeout: 3000 })
        await expect(progress).toHaveText(/^1 de/, { timeout: 3000 })
      }).toPass({ timeout: 20_000 })
      await page.getByRole('button', { name: 'Terminar compra' }).click()
      const row = page.locator('dl > div', { hasText: 'Tienda' }).first()
      await expect(row).toBeVisible()
      expect(await sideways(page), 'Resumen').toBe(0)
      // The label reads on one line: it has not been squashed.
      const label = await row.locator('dt').boundingBox()
      expect(label!.height).toBeLessThan(30)

      await page.getByRole('link', { name: 'Volver a la lista' }).click()
      await page
        .getByRole('navigation', { name: 'Principal' })
        .getByRole('link', { name: 'Historial' })
        .click()
      await page
        .getByRole('link', { name: /producto/ })
        .first()
        .click({ timeout: 40_000 })
      await expect(page.getByRole('heading', { name: /Comprado/ })).toBeVisible()
      expect(await sideways(page), 'Detalle de la compra').toBe(0)
    })
  }

  // Subir · Bajar · Listo did not shrink (min-w-0 did not beat MINOR's minimum): it overflowed up to 92 px.
  for (const width of [320, 360, 400]) {
    test(`the bar to move a section fits at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height: 900 })
      await createHousehold(page)
      await page
        .getByRole('navigation', { name: 'Principal' })
        .getByRole('link', { name: 'Tiendas' })
        .click()
      await page
        .getByRole('button', { name: /^Mover / })
        .nth(2)
        .click()
      const listo = page.getByRole('button', { name: 'Listo', exact: true })
      await expect(listo).toBeVisible()
      expect(await sideways(page)).toBe(0)
      const box = await listo.boundingBox()
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 0.5)
    })
  }

  // On desktop the tabs spread over the whole width, far from the 560 px column.
  test('on desktop the tabs sit under the column', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await createHousehold(page)
    const links = page.getByRole('navigation', { name: 'Principal' }).getByRole('link')
    const first = await links.first().boundingBox()
    const last = await links.last().boundingBox()
    expect(first!.x).toBeGreaterThanOrEqual((1280 - 560) / 2 - 0.5)
    expect(last!.x + last!.width).toBeLessThanOrEqual((1280 + 560) / 2 + 0.5)
  })
})
