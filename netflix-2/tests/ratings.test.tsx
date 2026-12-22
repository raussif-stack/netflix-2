import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { RatingsProvider } from '@/app/providers/RatingsProvider'
import { RatingControl } from '@/components/common/RatingControl'
import { ratingPercent } from '@/services/supabase/ratings'

const mocks = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn(), user: { id: 'user-a' } as { id: string } | null }))
vi.mock('@/app/providers/AuthProvider', () => ({ useAuth: () => ({ user: mocks.user, loading: false }) }))
vi.mock('@/services/supabase/ratings', async importOriginal => ({
  ...await importOriginal<typeof import('@/services/supabase/ratings')>(), loadRatings: mocks.load, saveRating: mocks.save,
}))
beforeEach(() => { vi.resetAllMocks(); mocks.user = { id: 'user-a' }; mocks.save.mockResolvedValue(undefined) })
function show() { render(<MemoryRouter><RatingsProvider><RatingControl kind="series" id="vida-2" title="A VIDA 2%" /></RatingsProvider></MemoryRouter>) }
describe('avaliações', () => {
  it('calcula a porcentagem e atualiza o voto existente', async () => {
    expect(ratingPercent(4.5)).toBe(90)
    mocks.load.mockResolvedValueOnce({ summaries: { 'series:vida-2': { average: 4, count: 2 } }, mine: { 'series:vida-2': 4 } })
      .mockResolvedValueOnce({ summaries: { 'series:vida-2': { average: 4.5, count: 2 } }, mine: { 'series:vida-2': 5 } })
    show()
    await screen.findByText('80% · 2 votos')
    await userEvent.click(screen.getByRole('button', { name: 'Avaliar A VIDA 2% com 5 estrelas' }))
    await screen.findByText('90% · 2 votos')
    expect(mocks.save).toHaveBeenCalledWith('user-a', 'series', 'vida-2', 5)
  })
  it('pede login para visitantes sem gravar votos', async () => {
    mocks.user = null
    mocks.load.mockResolvedValue({ summaries: {}, mine: {} })
    show()
    await screen.findByText('Sem votos')
    await userEvent.click(screen.getByRole('button', { name: 'Avaliar A VIDA 2% com 3 estrelas' }))
    expect(screen.getByRole('link', { name: 'Entre' }).getAttribute('href')).toBe('/login')
    expect(mocks.save).not.toHaveBeenCalled()
  })
})
