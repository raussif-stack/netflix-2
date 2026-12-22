import { test, expect } from '@playwright/test'
test('catálogo, busca, favoritos e tema', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'A VIDA 2%' }).first()).toBeVisible()
  await page.getByRole('button', { name: '+ Salvar' }).first().click()
  await page.getByRole('link', { name: 'Minha lista' }).click()
  await expect(page.getByRole('heading', { name: 'Minha lista' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'A VIDA 2%' })).toBeVisible()
  await page.getByRole('searchbox').fill('EP 010')
  await page.getByRole('button', { name: 'Pesquisar' }).click()
  await expect(page.getByText('Resultados para “EP 010”')).toBeVisible()
  await page.getByRole('button', { name: /Ativar tema/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', /dark|light/)
})
test('episódio sem vídeo e navegação direta', async ({ page }) => {
  await page.goto('/assistir/vida-2/vida-2%3A1%3A245')
  await expect(page.getByText('Vídeo ainda não cadastrado.')).toBeVisible()
  await expect(page.getByRole('link', { name: '← Anterior' })).toBeVisible()
})
test('PWA abre uma rota armazenada offline', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await context.setOffline(true)
  await page.goto('/serie/vida-2')
  await expect(page.getByRole('heading', { name: 'A VIDA 2%' })).toBeVisible()
  await context.setOffline(false)
})

test('player registra progresso recebido pela API', async ({ page }) => {
  await page.route('https://www.youtube.com/iframe_api', route => route.fulfill({
    contentType: 'application/javascript',
    body: `
      window.YT = { Player: class {
        constructor(el, options) {
          this.options = options;
          const frame = document.createElement('iframe');
          frame.title = 'Player de teste'; el.replaceWith(frame);
          window.testPlayer = this;
        }
        getCurrentTime() { return 30 }
        getDuration() { return 120 }
        destroy() {}
      }};
      window.onYouTubeIframeAPIReady();
    `,
  }))
  await page.goto('/assistir/vida-2/vida-2%3A1%3A001')
  await page.waitForFunction(() => Boolean((window as unknown as { testPlayer?: unknown }).testPlayer))
  await page.evaluate(() => {
    const p = (window as unknown as { testPlayer: { options: { events: { onStateChange: (e: { data: number }) => void } } } }).testPlayer
    p.options.events.onStateChange({ data: 2 })
  })
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('netflix2-activity-v2') || '{}').progress?.['vida-2:1:001']?.seconds)).toBe(30)
})