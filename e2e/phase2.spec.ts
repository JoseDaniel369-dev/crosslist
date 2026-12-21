import { expect, test, type Page } from '@playwright/test'
import { addByTyping, createHousehold, joinOnSecondDevice } from './helpers'

// Trips write to the server and WebKit on Windows loses emulator requests
// (see store.spec.ts): the F2 flows are tested in Chromium.
test.skip(({ browserName }) => browserName === 'webkit', 'WebKit en Windows pierde peticiones')

const nav = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name }).click()

/** Buys everything there is: «Al carro» until the end and «Terminar compra». */
async function shopAll(page: Page, count: number) {
  await nav(page, 'Comprar')
  const progress = page.getByText(/^\d+ de \d+/).first()
  // Until the list loads the counter reads «0 de 0»: counting from there would accept a tap that never happened.
  await expect(progress).toHaveText(/^0 de [1-9]/)
  for (let i = 1; i <= count; i++) {
    // A tap while the board turns is lost: repeat it until the counter goes up.
    await expect(async () => {
      await page.getByRole('button', { name: 'Al carro' }).click({ timeout: 3_000 })
      await expect(progress).toHaveText(new RegExp(`^${i} de`), { timeout: 3_000 })
    }).toPass({ timeout: 20_000 })
  }
  await page.getByRole('button', { name: 'Terminar compra' }).click()
  await expect(page.getByRole('heading', { name: 'Compra terminada' })).toBeAttached()
}

test.describe('Phase 2: a single person', () => {
  test.beforeEach(async ({ page }) => {
    await createHousehold(page)
  })

  test('finishing shows the summary, stays in the history and can be repeated', async ({
    page,
  }) => {
    await addByTyping(page, 'leche')
    await addByTyping(page, 'pan')
    await shopAll(page, 2)
    await expect(page.getByText('Productos en el carro')).toBeVisible()
    await page.getByRole('link', { name: 'Volver a la lista' }).click()
    await expect(page.getByText('La lista está vacía')).toBeVisible()

    await nav(page, 'Historial')
    await expect(page.getByRole('heading', { name: 'Historial', level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Gasto por mes' })).toBeVisible()
    // The trip appears once the server confirms the finish time.
    await page.getByRole('link', { name: /2 productos/ }).click({ timeout: 20_000 })
    await expect(page.getByRole('heading', { name: /Comprado · 2/ })).toBeVisible()

    await page.getByRole('button', { name: 'Repetir esta compra' }).click()
    await expect(page.getByRole('button', { name: /^Leche/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Pan/ })).toBeVisible()
  })

  test('a budget that is exceeded is reported in the summary', async ({ page }) => {
    await addByTyping(page, 'leche')
    await page.getByRole('button', { name: /Tu compra de hoy|Mi súper/ }).click()
    const presupuesto = page.getByLabel('Presupuesto de esta compra')
    await presupuesto.fill('1')
    await presupuesto.press('Enter')

    await nav(page, 'Comprar')
    await page.getByRole('textbox', { name: 'Precio por unidad, en euros' }).fill('2,50')
    await page.getByRole('button', { name: 'Al carro' }).click()
    await page.getByRole('button', { name: 'Terminar compra' }).click()
    await expect(page.getByText(/Te pasaste/)).toBeVisible()
  })

  test('partial quantities: what is missing goes back to the list', async ({ page }) => {
    await addByTyping(page, '3 leches')
    await nav(page, 'Comprar')
    await page.getByRole('button', { name: 'Una menos' }).click()
    await page.getByRole('button', { name: 'Al carro' }).click()
    await page.getByRole('button', { name: 'Terminar compra' }).click()
    await expect(page.getByRole('heading', { name: 'Faltaron unidades' })).toBeVisible()
    await expect(page.getByText('falta 1')).toBeVisible()
    await page.getByRole('link', { name: 'Volver a la lista' }).click()
    await expect(page.getByRole('button', { name: /^Leche/ })).toBeVisible()
  })

  test('templates: save the list and add it again', async ({ page }) => {
    await addByTyping(page, 'carbón')
    await addByTyping(page, 'hielo')
    await page.getByRole('button', { name: 'Plantillas' }).click()
    await page.getByLabel('Nombre de la plantilla').fill('Barbacoa')
    await page.getByRole('button', { name: 'Guardar plantilla' }).click()
    const plantilla = page.getByRole('button', { name: /Añadir la plantilla Barbacoa/ })
    await expect(plantilla).toBeVisible()
    await plantilla.click()
    await expect(page.getByText('Añadida a la lista')).toBeVisible()
    await page.getByRole('button', { name: 'Listo' }).click()
    // What was already there adds up the quantity: charcoal goes to 2.
    await expect(page.getByRole('button', { name: /^Carbón/ })).toContainText('2')
  })

  test('sharing text from another app offers to add it', async ({ page }) => {
    await page.goto('/compartir?text=2%20leches%0Apan')
    await expect(page.getByRole('button', { name: 'Añadir 2 productos' })).toBeVisible()
    await page.getByRole('button', { name: 'Añadir 2 productos' }).click()
    await expect(page.getByRole('button', { name: /^Leche/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Pan/ })).toBeVisible()
  })

  test('a second store is created and selected', async ({ page }) => {
    await addByTyping(page, 'leche')
    await nav(page, 'Tiendas')
    await page.getByLabel('Nombre de la nueva tienda').fill('Lidl')
    await page.getByRole('button', { name: 'Añadir tienda' }).click()
    await expect(page.getByLabel('Tienda de hoy').locator('option')).toHaveCount(2)
    await expect(page.getByLabel('Tienda de hoy')).toHaveValue(/.+/)
    await expect(page.getByLabel('Nombre de la tienda')).toHaveValue('Lidl')
  })

  test('backup: download and import', async ({ page }) => {
    await addByTyping(page, 'leche')
    await shopAll(page, 1)
    await page.getByRole('link', { name: 'Volver a la lista' }).click()
    await nav(page, 'Ajustes')

    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Descargar copia' }).click()
    const file = await download
    expect(file.suggestedFilename()).toMatch(/^crosslist-copia-\d{4}-\d{2}-\d{2}\.json$/)
    const path = await file.path()
    const { readFileSync } = await import('node:fs')
    const content = readFileSync(path, 'utf8')
    const backup = JSON.parse(content) as { app: string; products: { normName: string }[] }
    expect(backup.app).toBe('crosslist')
    expect(backup.products.map((p) => p.normName)).toContain('leche')

    await page.getByLabel('Archivo de copia de seguridad').setInputFiles({
      name: 'copia.json',
      mimeType: 'application/json',
      buffer: Buffer.from(content),
    })
    await page.getByRole('button', { name: 'Importar', exact: true }).click()
    await expect(page.getByText(/Copia importada/)).toBeVisible()
  })

  test('a file that is not a backup is rejected', async ({ page }) => {
    await nav(page, 'Ajustes')
    await page.getByLabel('Archivo de copia de seguridad').setInputFiles({
      name: 'otra-cosa.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"hola":1}'),
    })
    await expect(page.getByText('El archivo no es una copia de CrossList.')).toBeVisible()
  })

  test('zen mode: no score in the summary', async ({ page }) => {
    await addByTyping(page, 'leche')
    await nav(page, 'Ajustes')
    await page.getByRole('switch', { name: /Modo zen/ }).click()
    await nav(page, 'Lista')
    await shopAll(page, 1)
    await expect(page.getByText('Tu nota')).toHaveCount(0)
  })

  test('left-handed: the «Saltar» and «No hay» buttons swap places', async ({ page }) => {
    await addByTyping(page, 'leche')
    const x = async (name: string) =>
      (await page.getByRole('button', { name }).boundingBox())?.x ?? 0
    await nav(page, 'Comprar')
    const rightHanded = (await x('Saltar')) < (await x('No hay'))
    await page
      .getByRole('link', { name: 'Volver a la lista' })
      .or(page.getByLabel('Volver a la lista'))
      .first()
      .click()
    await nav(page, 'Ajustes')
    await page.getByRole('radio', { name: 'Zurdo' }).check({ force: true })
    await nav(page, 'Comprar')
    const leftHanded = (await x('Saltar')) < (await x('No hay'))
    expect(rightHanded).toBe(true)
    expect(leftHanded).toBe(false)
  })

  test('deleting my data goes back to the welcome screen', async ({ page }) => {
    await addByTyping(page, 'leche')
    await nav(page, 'Ajustes')
    await page.getByRole('button', { name: 'Borrar mis datos' }).click()
    await page.getByRole('button', { name: 'Sí, borrar todo' }).click()
    await expect(page).toHaveURL(/\/bienvenida$/, { timeout: 30_000 })
  })

  test('no overflow at 320 px on the new screens', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await addByTyping(page, 'leche')
    for (const ruta of ['/', '/historial', '/tiendas', '/ajustes']) {
      await page.goto(ruta)
      await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible()
      const overflow = await page.evaluate<number>(
        'document.documentElement.scrollWidth - document.documentElement.clientWidth',
      )
      expect(overflow, `desborda en ${ruta}`).toBeLessThanOrEqual(0)
    }
  })
})

test('importing a backup into a new household brings back the history and the products', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(90_000)
  await createHousehold(page, 'Ana', 'Casa')
  await addByTyping(page, 'leche')
  await shopAll(page, 1)
  await page.getByRole('link', { name: 'Volver a la lista' }).click()
  await nav(page, 'Ajustes')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Descargar copia' }).click()
  const content = (await import('node:fs')).readFileSync(await (await download).path(), 'utf8')

  // A new phone with another empty household: the backup restores what was bought.
  const other = await browser.newContext({ baseURL: baseURL ?? undefined, locale: 'es-ES' })
  const nuevo = await other.newPage()
  await createHousehold(nuevo, 'Luis', 'Otra casa')
  await nav(nuevo, 'Ajustes')
  await nuevo.getByLabel('Archivo de copia de seguridad').setInputFiles({
    name: 'copia.json',
    mimeType: 'application/json',
    buffer: Buffer.from(content),
  })
  await nuevo.getByRole('button', { name: 'Importar', exact: true }).click()
  await expect(nuevo.getByText(/1 compra nueva/)).toBeVisible({ timeout: 20_000 })
  await nav(nuevo, 'Historial')
  await expect(nuevo.getByRole('link', { name: /1 producto\b/ })).toBeVisible({ timeout: 20_000 })
  await other.close()
})

test.describe('Phase 2: as a team', () => {
  test('live presence and requests', async ({ page, browser, baseURL }) => {
    test.setTimeout(120_000)
    await createHousehold(page, 'Ana', 'Casa')
    await addByTyping(page, 'leche')
    await addByTyping(page, 'tomates')
    const { second: luis, other } = await joinOnSecondDevice(page, browser, baseURL)
    await expect(luis.getByRole('button', { name: /^Tomates/ })).toBeVisible()

    await luis
      .getByRole('navigation', { name: 'Principal' })
      .getByRole('link', { name: 'Comprar' })
      .click()
    await expect(luis.locator('#objetivo')).toHaveText('Objetivo: Tomates')

    // Ana, on the list, sees where Luis is.
    await nav(page, 'Lista')
    await expect(page.getByRole('status').filter({ hasText: /Luis está/ })).toBeVisible({
      timeout: 30_000,
    })

    // And what Ana adds now reaches Luis marked as new.
    await addByTyping(page, 'yogures')
    await expect(luis.getByText(/nuevo/i).first()).toBeVisible({ timeout: 30_000 })
    await other.close()
  })

  test('splitting the trip: each person sees only their stretch', async ({
    page,
    browser,
    baseURL,
  }) => {
    test.setTimeout(120_000)
    await createHousehold(page, 'Ana', 'Casa')
    await addByTyping(page, 'leche')
    await addByTyping(page, 'tomates')
    const { second: luis, other } = await joinOnSecondDevice(page, browser, baseURL)
    await expect(luis.getByRole('button', { name: /^Tomates/ })).toBeVisible()
    await luis
      .getByRole('navigation', { name: 'Principal' })
      .getByRole('link', { name: 'Comprar' })
      .click()
    await expect(luis.locator('#objetivo')).toHaveText('Objetivo: Tomates')

    await nav(page, 'Comprar')
    await expect(page.locator('#objetivo')).toHaveText('Objetivo: Tomates')
    await page.getByRole('button', { name: 'Repartir la compra' }).click({ timeout: 30_000 })
    await page.getByRole('button', { name: 'Aplicar el reparto' }).click()

    // Ana takes the fruit and Luis the dairy: their queue changes by itself.
    await expect(luis.locator('#objetivo')).toHaveText('Objetivo: Leche', { timeout: 30_000 })
    await page.getByRole('button', { name: 'Al carro' }).click()
    await expect(page.getByText(/Tu parte está hecha/)).toBeVisible()

    // What Ana adds in one of Luis's sections becomes his: it does not vanish from his queue.
    await page.getByRole('button', { name: /Se te olvidaba algo/ }).click()
    const campo = page.getByLabel('Añadir un producto')
    await campo.fill('detergente')
    await campo.press('Enter')
    await page.getByRole('button', { name: 'Listo' }).click()
    await expect(page.locator('#objetivo')).toHaveText('Objetivo: Detergente', { timeout: 20_000 })
    await other.close()
  })
})
