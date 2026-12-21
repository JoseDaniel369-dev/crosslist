import { expect, test } from '@playwright/test'

/** Target mode with the onboarding sample list (in memory, no household). */
test.describe('Target mode', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/probar')
  })

  const objetivo = (page: import('@playwright/test').Page) => page.locator('#objetivo')
  const resueltos = (page: import('@playwright/test').Page) =>
    page.getByText(/^\d+ de 18/, { exact: false })

  test('«Al carro» adds the price and moves to the next one', async ({ page }) => {
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
    await page.getByRole('button', { name: 'Al carro' }).click()
    await expect(objetivo(page)).toHaveText('Objetivo: Tomates pera')
    await expect(page.getByText('Total en el carro: 1,89 €')).toBeAttached()
    await expect(resueltos(page)).toContainText('1 de 18')
  })

  test('the price is corrected on the card and multiplied by the quantity', async ({ page }) => {
    // Bananas and tomatoes into the cart; the third one is 2 avocados at 0,99 €.
    await page.getByRole('button', { name: 'Al carro' }).click()
    await page.getByRole('button', { name: 'Al carro' }).click()
    await expect(objetivo(page)).toHaveText('Objetivo: Aguacates')
    const precio = page.getByRole('textbox', { name: 'Precio por unidad, en euros' })
    await precio.fill('1,10')
    await expect(page.getByText('= 2,20 €')).toBeVisible()
    await page.getByRole('button', { name: 'Al carro' }).click()
    await expect(page.getByText('Total en el carro: 5,54 €')).toBeAttached()
  })

  test('«Saltar» sends it to the end and «Deshacer» brings it back', async ({ page }) => {
    await page.getByRole('button', { name: 'Saltar' }).click()
    await expect(objetivo(page)).toHaveText('Objetivo: Tomates pera')
    // While the undo row is visible the fixed button is hidden: undo from the row.
    await page
      .getByRole('region', { name: 'Avisos' })
      .getByRole('button', { name: 'Deshacer' })
      .click()
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
  })

  test('«No hay» counts as resolved and can be undone from the toast', async ({ page }) => {
    await page.getByRole('button', { name: 'No hay' }).click()
    await expect(resueltos(page)).toContainText('1 de 18')
    await page
      .getByRole('region', { name: 'Avisos' })
      .getByRole('button', { name: 'Deshacer' })
      .click()
    await expect(resueltos(page)).toContainText('0 de 18')
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
  })

  test('«Lo tengo delante»: tapping a queue row makes it the target', async ({ page }) => {
    await page.getByRole('button', { name: /Lo tengo delante: Aguacates/ }).click()
    await expect(objetivo(page)).toHaveText('Objetivo: Aguacates')
    await page.getByRole('button', { name: 'Al carro' }).click()
    // The order is not broken: the first one on the route comes back.
    await expect(objetivo(page)).toHaveText('Objetivo: Plátanos de Canarias')
  })
})
