import { expect, test, type Page } from '@playwright/test'
import { addByTyping, createHousehold } from './helpers'

test.skip(({ browserName }) => browserName === 'webkit', 'WebKit en Windows pierde peticiones')

const nav = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name }).click()

test.describe('Pulido visual', () => {
  test.beforeEach(async ({ page }) => {
    await createHousehold(page)
  })

  test('la barra inferior marca la pestaña activa', async ({ page }) => {
    const principal = page.getByRole('navigation', { name: 'Principal' })
    await expect(principal.getByRole('link', { name: 'Lista' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await nav(page, 'Ajustes')
    await expect(principal.getByRole('link', { name: 'Ajustes' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(principal.getByRole('link', { name: 'Lista' })).not.toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('con movimiento reducido solo hay fundidos: nada se desplaza ni crece', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await addByTyping(page, 'leche')
    await nav(page, 'Historial')
    await nav(page, 'Lista')
    const names = await page.evaluate<string[]>(
      'document.getAnimations().map((a) => a.animationName ?? "").filter(Boolean)',
    )
    for (const name of names) expect(name).toBe('fade-in')
  })

  test('lo que ya estaba en el carro no salta al volver a la Lista', async ({ page }) => {
    await addByTyping(page, 'leche')
    await addByTyping(page, 'pan')
    await nav(page, 'Comprar')
    const progress = page.getByText(/^\d+ de \d+/).first()
    await expect(progress).toHaveText(/^0 de 2/)
    await expect(async () => {
      await page.getByRole('button', { name: 'Al carro' }).click({ timeout: 3_000 })
      await expect(progress).toHaveText(/^1 de/, { timeout: 3_000 })
    }).toPass({ timeout: 20_000 })
    await page.getByRole('link', { name: 'Volver a la lista' }).click()
    await expect(page.getByText(/\(en el carro\)/)).toBeAttached()
    const pops = await page.evaluate<number>(
      'document.getAnimations().filter((a) => a.animationName === "pop").length',
    )
    expect(pops).toBe(0)
  })

  test('las animaciones de entrada no mueven la maquetación (CLS 0)', async ({ page }) => {
    await page.evaluate(`(() => {
      window.__cls = 0
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value
      }).observe({ type: 'layout-shift', buffered: true })
    })()`)
    await addByTyping(page, 'leche')
    await addByTyping(page, 'pan')
    for (const tab of ['Historial', 'Tiendas', 'Ajustes', 'Lista']) {
      await nav(page, tab)
      await page.waitForTimeout(450)
    }
    const cls = await page.evaluate<number>('window.__cls')
    expect(cls).toBeLessThan(0.01)
  })
})
