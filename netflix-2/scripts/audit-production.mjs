import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const origin = process.env.AUDIT_URL || 'https://2porcentouniverso.vercel.app'
const browser = await chromium.launch()
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 850 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    const visit = async path => {
      const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded' })
      assert.equal(response?.status(), 200, path)
      await page.locator('main h1').first().waitFor({ timeout: 30000 })
    }
    await visit('/')
    await page.getByRole('heading', { name: 'Explore o catálogo' }).waitFor()
    assert.ok(await page.locator('.catalog-carousel .series-card').count() > 0)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    await page.getByRole('searchbox').fill('VIDA 2%')
    await page.getByRole('searchbox').press('Enter')
    await page.waitForURL('**/buscar?**')
    await page.getByRole('link', { name: /A VIDA 2%/ }).first().waitFor()
    await visit('/serie/vida-2')
    await page.getByRole('button', { name: '+ Minha lista' }).click()
    await page.getByRole('button', { name: '✓ Na minha lista' }).waitFor()
    await visit('/minha-lista')
    await page.getByText('A VIDA 2%', { exact: true }).first().waitFor()
    await visit('/admin')
    await page.getByRole('heading', { name: 'Acesso restrito' }).waitFor()
    await visit('/login')
    await page.getByRole('textbox', { name: /e-mail/i }).waitFor()
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
    assert.deepEqual(errors, [])
    await context.setOffline(true)
    await visit('/minha-lista')
    await page.getByText('A VIDA 2%', { exact: true }).first().waitFor()
    await context.setOffline(false)
    await context.close()
    console.log(`${width}px: catálogo, busca, favoritos locais, acesso restrito, login e offline OK`)
  }
} finally {
  await browser.close()
}
