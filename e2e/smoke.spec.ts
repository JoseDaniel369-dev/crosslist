import { expect, test } from '@playwright/test'

test('la app arranca y se navega entre pantallas', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Lista de la compra' })).toBeVisible()

  const nav = page.getByRole('navigation', { name: 'Principal' })
  await nav.getByRole('link', { name: 'Tiendas' }).click()
  await expect(page.getByRole('heading', { name: 'Tiendas' })).toBeVisible()

  // El Modo Objetivo va a pantalla completa y se vuelve con la flecha.
  await nav.getByRole('link', { name: 'Comprar' }).click()
  await expect(page.getByRole('heading', { name: 'Modo Objetivo' })).toBeAttached()
  await page.getByRole('link', { name: 'Volver a la lista' }).click()
  await expect(page.getByRole('heading', { name: 'Lista de la compra' })).toBeVisible()
})

test('el enlace de invitación abre la pantalla para unirse', async ({ page }) => {
  await page.goto('/unirse/abc123')
  await expect(page.getByRole('heading', { name: 'Unirse al hogar' })).toBeVisible()
})
