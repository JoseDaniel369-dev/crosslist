import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test'

/** Recorre el onboarding y deja al usuario con un hogar nuevo, en la pantalla de la lista. */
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

/** Añade un producto escribiéndolo y pulsando Enter. */
export async function addByTyping(page: Page, text: string) {
  const field = page.getByLabel('Añadir un producto')
  await field.fill(text)
  await field.press('Enter')
  await expect(field).toHaveValue('')
}

/**
 * Invita desde `page` (que ya tiene un hogar) y une a otra persona desde un segundo contexto, como
 * en otro móvil. Devuelve la página de la segunda persona y su contexto (hay que cerrarlo).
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
  // La invitación se escribe sin esperar: si aún no ha llegado, se recarga; si no, se espera la lectura.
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
