import { expect, test } from '@playwright/test'

/** Modo Objetivo con la lista de ejemplo (datos sintéticos, sin Firestore todavía). */
test.describe('Modo Objetivo', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/comprar')
  })

  const objetivo = (page: import('@playwright/test').Page) => page.locator('#objetivo')
  const resueltos = (page: import('@playwright/test').Page) =>
    page.getByText(/^\d+ de 18/, { exact: false })

  test('«Al carro» suma el precio y pasa al siguiente', async ({ page }) => {
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
    await page.getByRole('button', { name: 'Al carro' }).click()
    await expect(objetivo(page)).toHaveText('Objetivo: Tomates pera')
    await expect(page.getByText('Total en el carro: 1,89 €')).toBeAttached()
    await expect(resueltos(page)).toContainText('1 de 18')
  })

  test('el precio se corrige en la tarjeta y multiplica por la cantidad', async ({ page }) => {
    // Plátanos y tomates al carro; el tercero son 2 aguacates a 0,99 €.
    await page.getByRole('button', { name: 'Al carro' }).click()
    await page.getByRole('button', { name: 'Al carro' }).click()
    await expect(objetivo(page)).toHaveText('Objetivo: Aguacates')
    const precio = page.getByRole('textbox', { name: 'Precio por unidad, en euros' })
    await precio.fill('1,10')
    await expect(page.getByText('= 2,20 €')).toBeVisible()
    await page.getByRole('button', { name: 'Al carro' }).click()
    await expect(page.getByText('Total en el carro: 5,54 €')).toBeAttached()
  })

  test('«Saltar» lo manda al final y «Deshacer» lo devuelve', async ({ page }) => {
    await page.getByRole('button', { name: 'Saltar' }).click()
    await expect(objetivo(page)).toHaveText('Objetivo: Tomates pera')
    // Mientras se ve la fila de deshacer, el botón fijo se oculta: se deshace desde la fila.
    await page
      .getByRole('region', { name: 'Avisos' })
      .getByRole('button', { name: 'Deshacer' })
      .click()
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
  })

  test('«No hay» cuenta como resuelto y se puede deshacer desde el aviso', async ({ page }) => {
    await page.getByRole('button', { name: 'No hay' }).click()
    await expect(resueltos(page)).toContainText('1 de 18')
    await page
      .getByRole('region', { name: 'Avisos' })
      .getByRole('button', { name: 'Deshacer' })
      .click()
    await expect(resueltos(page)).toContainText('0 de 18')
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
  })

  test('«Lo tengo delante»: tocar una fila de la cola la convierte en el objetivo', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Lo tengo delante: Aguacates/ }).click()
    await expect(objetivo(page)).toHaveText('Objetivo: Aguacates')
    await page.getByRole('button', { name: 'Al carro' }).click()
    // El orden no se rompe: vuelve el primero del recorrido.
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
  })
})
