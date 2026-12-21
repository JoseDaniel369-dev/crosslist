import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test'

/** Goes through the onboarding and leaves the user with a new household, on the list screen. */
export async function createHousehold(page: Page, name = 'Ana', household = 'Casa') {
  await page.goto('/')
  await expect(page).toHaveURL(/\/bienvenida$/)
  await page.getByRole('button', { name: 'Empezar' }).click()
  await page.getByLabel('Tu nombre').fill(name)
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByLabel('Nombre del hogar').fill(household)
  await page.getByRole('button', { name: 'Crear mi hogar' }).click()
  await expect(page.getByLabel('Añadir un producto')).toBeVisible()
}

/** Adds a product by typing it and pressing Enter. */
export async function addByTyping(page: Page, text: string) {
  const field = page.getByLabel('Añadir un producto')
  await field.fill(text)
  await field.press('Enter')
  await expect(field).toHaveValue('')
}

/**
 * Invites from `page` (which already has a household) and makes another person join from a second
 * context, as if on another phone. Returns that person's page and context (it must be closed).
 */
export async function joinOnSecondDevice(
  page: Page,
  browser: Browser,
  baseURL: string | undefined,
  name = 'Luis',
): Promise<{ second: Page; other: BrowserContext }> {
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Ajustes' })
    .click()
  await page.getByRole('button', { name: 'Copiar enlace de invitación' }).click()
  const code = await page.evaluate(async () => {
    for (let i = 0; i < 50; i++) {
      const key = Object.keys(localStorage).find((k) => k.startsWith('crosslist.invite.'))
      if (key) return localStorage.getItem(key)
      await new Promise((r) => setTimeout(r, 100))
    }
    return null
  })
  expect(code).toBeTruthy()

  const other = await browser.newContext({ baseURL: baseURL ?? undefined, locale: 'es-ES' })
  const second = await other.newPage()
  // The invite is written without waiting: if it has not arrived yet, reload; otherwise wait for the read.
  await second.goto(`/unirse/${code}`)
  await expect(async () => {
    if (await second.getByRole('heading', { name: 'Esta invitación ya no vale' }).isVisible()) {
      await second.reload()
    }
    await expect(second.getByRole('heading', { name: /te invita a/ })).toBeVisible({
      timeout: 12_000,
    })
  }).toPass({ timeout: 60_000 })
  await second.getByLabel('Tu nombre').fill(name)
  await second.getByRole('button', { name: /^Unirme a / }).click()
  await expect(second.getByLabel('Añadir un producto')).toBeVisible()
  return { second, other }
}
