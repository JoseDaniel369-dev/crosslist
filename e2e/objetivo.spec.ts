import { expect, test, type Page } from '@playwright/test'
import { addByTyping, createHousehold } from './helpers'

const panel = (page: Page) => page.locator('section[aria-labelledby="objetivo"]')
const objetivo = (page: Page) => page.locator('#objetivo')

/** Arrastra con el puntero dentro del panel, en pasos, como un dedo. */
async function drag(page: Page, dx: number) {
  const box = (await panel(page).boundingBox())!
  const y = box.y + 20
  const x = box.x + box.width / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) await page.mouse.move(x + (dx * i) / 8, y)
  await page.mouse.up()
}

test.describe('Modo Objetivo: deslizar', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/probar')
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
  })

  test('deslizar a la derecha mete al carro', async ({ page }) => {
    await drag(page, 220)
    await expect(objetivo(page)).toHaveText('Objetivo: Tomates pera')
    await expect(page.getByText('Total en el carro: 1,89 €')).toBeAttached()
  })

  test('deslizar a la izquierda salta', async ({ page }) => {
    await drag(page, -220)
    await expect(objetivo(page)).toHaveText('Objetivo: Tomates pera')
    await expect(page.getByText('MÁS TARDE').first()).toBeVisible()
  })

  test('un arrastre corto no hace nada y el panel vuelve a su sitio', async ({ page }) => {
    await drag(page, 40)
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
    // Vuelve a su sitio con una transición corta: se espera a que termine.
    await expect
      .poll(async () => Math.abs((await panel(page).boundingBox())!.x - 16))
      .toBeLessThan(2)
  })

  test('tocar el campo de precio no inicia el gesto', async ({ page }) => {
    const precio = page.getByRole('textbox', { name: 'Precio por unidad, en euros' })
    const box = (await precio.boundingBox())!
    await page.mouse.move(box.x + 20, box.y + 10)
    await page.mouse.down()
    await page.mouse.move(box.x + 260, box.y + 10, { steps: 6 })
    await page.mouse.up()
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
  })
})

test.describe('Vista Lista', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/probar')
    await page.getByRole('button', { name: 'Ver la lista completa' }).click()
  })

  test('tachar en su sitio: la fila no cambia de posición', async ({ page }) => {
    const fila = page.getByRole('button', { name: /^Plátanos de Canarias/ })
    const antes = (await fila.boundingBox())!.y
    await fila.click()
    await expect(fila).toHaveAttribute('aria-pressed', 'true')
    expect(Math.abs((await fila.boundingBox())!.y - antes)).toBeLessThan(1)
    await expect(page.getByText(/Total en el carro: [1-9]/)).toBeAttached()
  })

  test('tocar de nuevo la reabre; «No hay» y deshacer', async ({ page }) => {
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

  test('se vuelve al Modo Objetivo', async ({ page }) => {
    await page.getByRole('button', { name: 'Volver al Modo Objetivo' }).click()
    await expect(objetivo(page)).toBeAttached()
  })
})

test.describe('Compra real: celebraciones y añadir sobre la marcha', () => {
  test.beforeEach(async ({ page }) => {
    await createHousehold(page)
    await addByTyping(page, 'leche')
    await page
      .getByRole('navigation', { name: 'Principal' })
      .getByRole('link', { name: 'Comprar' })
      .click()
    await expect(objetivo(page)).toHaveText('Objetivo: Leche')
  })

  test('al completar la sección se avisa y al terminar sale «Todo listo»', async ({ page }) => {
    await page.getByRole('button', { name: 'Al carro' }).click()
    await expect(page.getByText('Lácteos completada')).toBeVisible()
    await expect(objetivo(page)).toHaveText('Todo listo')
    await expect(page.getByRole('button', { name: 'Terminar compra' })).toBeVisible()
  })

  test('«¡Se te olvidaba algo?» añade y entra en la cola', async ({ page }) => {
    await page.getByRole('button', { name: /Se te olvidaba algo/ }).click()
    const campo = page.getByLabel('Añadir un producto')
    await campo.fill('tomates')
    await campo.press('Enter')
    await expect(page.getByText('Añadido:')).toBeVisible()
    await page.getByRole('button', { name: 'Listo' }).click()
    // Frutas y verduras va antes que lácteos: el recién añadido pasa a ser el objetivo.
    await expect(objetivo(page)).toHaveText('Objetivo: Tomates')
  })

  test('terminar la compra la guarda y vuelve a la lista vacía', async ({ page }) => {
    await page.getByRole('button', { name: 'Al carro' }).click()
    await page.getByRole('button', { name: 'Terminar compra' }).click()
    // Al terminar se ve el resumen de la compra; de ahí se vuelve a la lista, ya vacía.
    await expect(page.getByRole('heading', { name: 'Compra terminada' })).toBeAttached()
    await page.getByRole('link', { name: 'Volver a la lista' }).click()
    await expect(page.getByLabel('Añadir un producto')).toBeVisible()
    await expect(page.getByText('La lista está vacía')).toBeVisible()
  })
})

test('los ajustes de la compra se guardan en el dispositivo', async ({ page }) => {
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

test('el tema y el alto contraste se aplican, se guardan y no parpadean al recargar', async ({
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
