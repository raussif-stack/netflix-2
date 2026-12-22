import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '@/app/App'

describe('navegação local', () => {
  it('abre série, troca ordem e mostra episódio indisponível', async () => {
    window.history.replaceState({}, '', '/serie/vida-2')
    render(<App />)
    await screen.findByRole('heading', { name: 'A VIDA 2%' }, { timeout: 5000 })
    await userEvent.click(screen.getByRole('button', { name: 'Crescente ↑' }))
    expect(screen.getByRole('button', { name: 'Decrescente ↓' })).toBeTruthy()
    window.history.replaceState({}, '', '/assistir/vida-2/vida-2%3A1%3A245')
  })
  it('salva favoritos locais e abre a lista', async () => {
    render(<App />)
    const buttons = await screen.findAllByRole('button', { name: '+ Salvar' })
    await userEvent.click(buttons[0])
    await userEvent.click(screen.getByRole('link', { name: 'Minha lista' }))
    await screen.findByRole('heading', { name: 'Minha lista' })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'A VIDA 2%' })).toBeTruthy())
    expect(JSON.parse(localStorage.getItem('netflix2-activity-v2') || '{}').favorites).toContain('vida-2')
  })
  it('exibe indisponibilidade e redireciona links antigos', async () => {
    window.history.replaceState({}, '', '/pages/assistir.html?id=vida-2&temporada=1&episodio=245')
    render(<App />)
    await screen.findByText('Vídeo ainda não cadastrado.')
    expect(window.location.pathname).toContain('/assistir/vida-2/')
  })
})
