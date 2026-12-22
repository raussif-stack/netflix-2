import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import Admin from '@/pages/Admin'

const mocks = vi.hoisted(() => ({ upload: vi.fn(), save: vi.fn(), reload: vi.fn() }))
vi.mock('@/app/providers/AuthProvider', () => ({ useAuth: () => ({ user: { id: 'admin' }, admin: true, loading: false }) }))
vi.mock('@/app/providers/CatalogProvider', () => ({ useCatalog: () => ({ reload: mocks.reload, series: [{
  id: 'serie', title: 'Série', category: 'Categoria', description: '', banner: '/banner.jpg', poster: '/capa.jpg', posterFallback: '/alternativa.jpg', featured: false, seasons: [],
}] }) }))
vi.mock('@/services/supabase/admin', () => ({ saveRecord: mocks.save, deleteRecord: vi.fn() }))
vi.mock('@/services/supabase/catalogImages', async importOriginal => ({
  ...await importOriginal<typeof import('@/services/supabase/catalogImages')>(), uploadCatalogImage: mocks.upload,
}))
beforeEach(() => {
  vi.resetAllMocks()
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:preview') })
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() })
  mocks.upload.mockResolvedValue('https://example.invalid/new.png')
})
describe('imagens do catálogo', () => {
  it('envia a imagem escolhida e preserva as outras referências', async () => {
    render(<MemoryRouter><Admin /></MemoryRouter>)
    await userEvent.selectOptions(screen.getByLabelText('Série'), 'serie')
    const file = new File(['image'], 'capa.png', { type: 'image/png' })
    await userEvent.upload(screen.getByLabelText('Capa', { exact: true }), file)
    await screen.findByRole('img', { name: 'Prévia de capa' })
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await screen.findByText('Alterações salvas.')
    expect(mocks.upload).toHaveBeenCalledWith(file)
    expect(mocks.save).toHaveBeenCalledWith('series', expect.objectContaining({ banner: '/banner.jpg', poster: 'https://example.invalid/new.png', poster_fallback: '/alternativa.jpg' }))
  })
  it('permite remover a capa alternativa sem alterar as demais', async () => {
    render(<MemoryRouter><Admin /></MemoryRouter>)
    await userEvent.selectOptions(screen.getByLabelText('Série'), 'serie')
    await userEvent.click(screen.getByRole('button', { name: 'Remover capa alternativa' }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await screen.findByText('Alterações salvas.')
    expect(mocks.upload).not.toHaveBeenCalled()
    expect(mocks.save).toHaveBeenCalledWith('series', expect.objectContaining({ poster_fallback: null }))
  })
})
