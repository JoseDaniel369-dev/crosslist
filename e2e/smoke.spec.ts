import { expect, test } from '@playwright/test'
import { createHousehold } from './helpers'

test('sin hogar, la app lleva al onboarding y de ahí a la lista', async ({ page }) => {
  await createHousehold(page)
  await expect(page.getByRole('heading', { name: 'Lista de la compra' })).toBeAttached()

  const nav = page.getByRole('navigation', { name: 'Principal' })
  await nav.getByRole('link', { name: 'Ajustes' }).click()
  await expect(page.getByRole('heading', { name: 'Hogar' })).toBeVisible()
  await expect(page.getByLabel('Nombre del hogar')).toHaveValue('Casa')

  // El Modo Objetivo va a pantalla completa y se vuelve con la flecha.
  await nav.getByRole('link', { name: 'Comprar' }).click()
  await expect(page.getByRole('heading', { name: 'Modo Objetivo' })).toBeAttached()
  await page.getByRole('link', { name: 'Volver a la lista' }).click()
  await expect(page.getByRole('heading', { name: 'Lista de la compra' })).toBeAttached()
})

test('el hogar se recuerda al recargar', async ({ page }) => {
  await createHousehold(page)
  await page.reload()
  await expect(page.getByLabel('Añadir un producto')).toBeVisible()
  await expect(page).not.toHaveURL(/bienvenida/)
})

test('una invitación que no existe lo dice', async ({ page }) => {
  await page.goto('/unirse/codigo-que-no-existe-0000')
  await expect(page.getByRole('heading', { name: 'Esta invitación ya no vale' })).toBeVisible()
})

test('la lista de ejemplo funciona sin hogar', async ({ page }) => {
  await page.goto('/bienvenida')
  await page.getByRole('link', { name: 'Probar con una lista de ejemplo' }).click()
  await expect(page).toHaveURL(/\/probar$/)
  await expect(page.getByRole('heading', { name: 'Modo Objetivo' })).toBeAttached()
})

test('el formulario se valida al enviar, no deshabilitando el botón', async ({ page }) => {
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

test('cada pantalla pone su título y mueve el foco al contenido', async ({ page }) => {
  await createHousehold(page)
  await expect(page).toHaveTitle('Lista de la compra · CrossList')
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Ajustes' })
    .click()
  await expect(page).toHaveTitle('Ajustes · CrossList')
  await expect(page.locator('main')).toBeFocused()
})
