import { test, expect } from '@playwright/test'

test('botão de voltar ao topo aparece após rolagem', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/serie/vida-2')
  const button = page.getByRole('button', { name: 'Voltar ao topo' })
  await expect(page.getByRole('heading', { name: 'A VIDA 2%' })).toBeVisible()
  await expect(button).toHaveCount(0)
  await page.evaluate(() => window.scrollTo(0, 700))
  await expect(button).toBeVisible()
  await button.click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await expect(button).toHaveCount(0)
})

test('seleção do destaque atualiza a série e o link', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Destacar A VOZ DOS 2%' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A VOZ DOS 2%')
  await expect(page.getByRole('link', { name: 'Explorar série' })).toHaveAttribute('href', '/serie/voz-dos-2')
  await page.getByRole('button', { name: 'Próxima série em destaque' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('LIVES 2%')
})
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
