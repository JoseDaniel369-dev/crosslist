import { expect, test, type Page } from '@playwright/test'
import { addByTyping, createHousehold } from './helpers'

const panel = (page: Page) => page.locator('section[aria-labelledby="objetivo"]')
const objetivo = (page: Page) => page.locator('#objetivo')

/** Drags with the pointer inside the board, in steps, like a finger. */
async function drag(page: Page, dx: number) {
  const box = (await panel(page).boundingBox())!
  const y = box.y + 20
  const x = box.x + box.width / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) await page.mouse.move(x + (dx * i) / 8, y)
  await page.mouse.up()
}

test.describe('Target mode: swipe', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/probar')
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
  })

  test('swiping right puts it in the cart', async ({ page }) => {
    await drag(page, 220)
    await expect(objetivo(page)).toHaveText('Objetivo: Tomates pera')
    await expect(page.getByText('Total en el carro: 1,89 €')).toBeAttached()
  })

  test('swiping left skips', async ({ page }) => {
    await drag(page, -220)
    await expect(objetivo(page)).toHaveText('Objetivo: Tomates pera')
    await expect(page.getByText('MÁS TARDE').first()).toBeVisible()
  })

  test('a short drag does nothing and the board goes back to its place', async ({ page }) => {
    await drag(page, 40)
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
    // It goes back with a short transition: wait for it to end.
    await expect
      .poll(async () => Math.abs((await panel(page).boundingBox())!.x - 16))
      .toBeLessThan(2)
  })

  test('tapping the price field does not start the gesture', async ({ page }) => {
    const precio = page.getByRole('textbox', { name: 'Precio por unidad, en euros' })
    const box = (await precio.boundingBox())!
    await page.mouse.move(box.x + 20, box.y + 10)
    await page.mouse.down()
    await page.mouse.move(box.x + 260, box.y + 10, { steps: 6 })
    await page.mouse.up()
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
  })
})

test.describe('List view', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/probar')
    await page.getByRole('button', { name: 'Ver la lista completa' }).click()
  })

  test('crossing off in place: the row does not change position', async ({ page }) => {
    const fila = page.getByRole('button', { name: /^Plátanos de Canarias/ })
    const antes = (await fila.boundingBox())!.y
    await fila.click()
    await expect(fila).toHaveAttribute('aria-pressed', 'true')
    expect(Math.abs((await fila.boundingBox())!.y - antes)).toBeLessThan(1)
    await expect(page.getByText(/Total en el carro: [1-9]/)).toBeAttached()
  })

  test('tapping again reopens it; «No hay» and undo', async ({ page }) => {
    const fila = page.getByRole('button', { name: /^Plátanos de Canarias/ })
    await fila.click()
    await fila.click()
    await expect(fila).toHaveAttribute('aria-pressed', 'false')

    await page.getByRole('button', { name: /^No hay: Tomates pera/ }).click()
    await expect(page.getByText('No hay ·').first()).toBeVisible()
    await page
      .getByRole('region', { name: 'Avisos' })
      .getByRole('button', { name: 'Deshacer' })
      .click()
    await expect(page.getByText('No hay ·')).toHaveCount(0)
  })

  test('you can go back to target mode', async ({ page }) => {
    await page.getByRole('button', { name: 'Volver al Modo Objetivo' }).click()
    await expect(objetivo(page)).toBeAttached()
  })
})

test.describe('Real trip: celebrations and adding on the go', () => {
  test.beforeEach(async ({ page }) => {
    await createHousehold(page)
    await addByTyping(page, 'leche')
    await page
      .getByRole('navigation', { name: 'Principal' })
      .getByRole('link', { name: 'Comprar' })
      .click()
    await expect(objetivo(page)).toHaveText('Objetivo: Leche')
  })

  test('completing the section is announced and finishing shows «Todo listo»', async ({ page }) => {
    await page.getByRole('button', { name: 'Al carro' }).click()
    await expect(page.getByText('Lácteos completada')).toBeVisible()
    await expect(objetivo(page)).toHaveText('Todo listo')
    await expect(page.getByRole('button', { name: 'Terminar compra' })).toBeVisible()
  })

  test('«¿Se te olvidaba algo?» adds and joins the queue', async ({ page }) => {
    await page.getByRole('button', { name: /Se te olvidaba algo/ }).click()
    const campo = page.getByLabel('Añadir un producto')
    await campo.fill('tomates')
    await campo.press('Enter')
    await expect(page.getByText('Añadido:')).toBeVisible()
    await page.getByRole('button', { name: 'Listo' }).click()
    // Fruit and vegetables come before dairy: the newly added product becomes the target.
    await expect(objetivo(page)).toHaveText('Objetivo: Tomates')
  })

  test('finishing the trip saves it and goes back to the empty list', async ({ page }) => {
    await page.getByRole('button', { name: 'Al carro' }).click()
    await page.getByRole('button', { name: 'Terminar compra' }).click()
    // Finishing shows the trip summary; from there you go back to the list, now empty.
    await expect(page.getByRole('heading', { name: 'Compra terminada' })).toBeAttached()
    await page.getByRole('link', { name: 'Volver a la lista' }).click()
    await expect(page.getByLabel('Añadir un producto')).toBeVisible()
    await expect(page.getByText('La lista está vacía')).toBeVisible()
  })
})

test('the shopping settings are saved on the device', async ({ page }) => {
  await createHousehold(page)
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Ajustes' })
    .click()
  const sonido = page.getByRole('switch', { name: 'Sonido' })
  await expect(sonido).toHaveAttribute('aria-checked', 'false')
  await sonido.click()
  await expect(sonido).toHaveAttribute('aria-checked', 'true')
  await page.reload()
  await expect(page.getByRole('switch', { name: 'Sonido' })).toHaveAttribute('aria-checked', 'true')
})

test('theme and high contrast are applied, saved and do not flicker on reload', async ({
  page,
}) => {
  await createHousehold(page)
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Ajustes' })
    .click()
  const html = page.locator('html')
  await expect(html).not.toHaveAttribute('data-theme', /.+/)

  await page.locator('label').filter({ hasText: 'Oscuro' }).click()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('switch', { name: 'Alto contraste' }).click()
  await expect(html).toHaveAttribute('data-contrast', 'high')

  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await expect(html).toHaveAttribute('data-contrast', 'high')

  await page.locator('label').filter({ hasText: 'Automático' }).click()
  await page.getByRole('switch', { name: 'Alto contraste' }).click()
  await expect(html).not.toHaveAttribute('data-theme', /.+/)
  await expect(html).not.toHaveAttribute('data-contrast', /.+/)
})
