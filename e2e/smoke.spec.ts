import { expect, test } from '@playwright/test'
import { createHousehold } from './helpers'

test('without a household, the app goes to the onboarding and from there to the list', async ({
  page,
}) => {
  await createHousehold(page)
  await expect(page.getByRole('heading', { name: 'Lista de la compra' })).toBeAttached()

  const nav = page.getByRole('navigation', { name: 'Principal' })
  await nav.getByRole('link', { name: 'Ajustes' }).click()
  await expect(page.getByRole('heading', { name: 'Hogar' })).toBeVisible()
  await expect(page.getByLabel('Nombre del hogar')).toHaveValue('Casa')

  // Target mode is full screen and you go back with the arrow.
  await nav.getByRole('link', { name: 'Comprar' }).click()
  await expect(page.getByRole('heading', { name: 'Modo Objetivo' })).toBeAttached()
  await page.getByRole('link', { name: 'Volver a la lista' }).click()
  await expect(page.getByRole('heading', { name: 'Lista de la compra' })).toBeAttached()
})

test('the household is remembered after a reload', async ({ page }) => {
  await createHousehold(page)
  await page.reload()
  await expect(page.getByLabel('Añadir un producto')).toBeVisible()
  await expect(page).not.toHaveURL(/bienvenida/)
})

test('an invite that does not exist says so', async ({ page }) => {
  await page.goto('/unirse/codigo-que-no-existe-0000')
  await expect(page.getByRole('heading', { name: 'Esta invitación ya no vale' })).toBeVisible()
})

test('the sample list works without a household', async ({ page }) => {
  await page.goto('/bienvenida')
  await page.getByRole('link', { name: 'Probar con una lista de ejemplo' }).click()
  await expect(page).toHaveURL(/\/probar$/)
  await expect(page.getByRole('heading', { name: 'Modo Objetivo' })).toBeAttached()
})

test('the form is validated on submit instead of disabling the button', async ({ page }) => {
  await page.goto('/bienvenida')
  await page.getByRole('button', { name: 'Empezar' }).click()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  const nombre = page.getByLabel('Tu nombre')
  await expect(page.getByText('Escribe tu nombre.')).toBeVisible()
  await expect(nombre).toHaveAttribute('aria-invalid', 'true')
  await expect(nombre).toBeFocused()
  await nombre.fill('Ana')
  await expect(page.getByText('Escribe tu nombre.')).toHaveCount(0)
})

test('each screen sets its title and moves the focus to the content', async ({ page }) => {
  await createHousehold(page)
  await expect(page).toHaveTitle('Lista de la compra · CrossList')
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Ajustes' })
    .click()
  await expect(page).toHaveTitle('Ajustes · CrossList')
  await expect(page.locator('main')).toBeFocused()
})
