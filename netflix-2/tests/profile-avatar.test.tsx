import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import Account from '@/pages/Account'

const mocks = vi.hoisted(() => ({
  getProfile: vi.fn(), saveProfile: vi.fn(), uploadAvatar: vi.fn(), signedAvatar: vi.fn(), removeAvatar: vi.fn(),
}))
vi.mock('@/services/supabase/client', () => ({ supabase: { auth: {} } }))
vi.mock('@/app/providers/AuthProvider', () => ({ useAuth: () => ({ user: { id: 'user-a', email: 'test@example.invalid' }, loading: false }) }))
vi.mock('@/services/supabase/activity', () => ({ getProfile: mocks.getProfile, saveProfile: mocks.saveProfile }))
vi.mock('@/services/supabase/avatars', async importOriginal => ({
  ...await importOriginal<typeof import('@/services/supabase/avatars')>(),
  uploadAvatar: mocks.uploadAvatar, signedAvatar: mocks.signedAvatar, removeAvatar: mocks.removeAvatar,
}))
beforeEach(() => {
  vi.resetAllMocks()
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:preview') })
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() })
  mocks.getProfile.mockResolvedValue({ display_name: 'Perfil', avatar_path: 'user-a/old.png' })
  mocks.signedAvatar.mockResolvedValue('https://example.invalid/photo')
  mocks.uploadAvatar.mockResolvedValue('user-a/new.png')
  mocks.saveProfile.mockResolvedValue(undefined)
  mocks.removeAvatar.mockResolvedValue(undefined)
})
function show() { render(<MemoryRouter><Account mode="profile" /></MemoryRouter>) }
describe('foto de perfil', () => {
  it('envia a foto e remove a anterior depois de salvar o perfil', async () => {
    show()
    await screen.findByDisplayValue('Perfil')
    const file = new File(['image'], 'photo.png', { type: 'image/png' })
    await userEvent.upload(screen.getByLabelText('Foto do perfil'), file)
    await screen.findByRole('img', { name: 'Prévia da foto do perfil' })
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await screen.findByText('Perfil salvo.')
    expect(mocks.uploadAvatar).toHaveBeenCalledWith('user-a', file)
    expect(mocks.saveProfile).toHaveBeenCalledWith(expect.objectContaining({ avatar_path: 'user-a/new.png', avatar_url: null }))
    expect(mocks.removeAvatar).toHaveBeenCalledWith('user-a', 'user-a/old.png')
  })
  it('limpa o novo arquivo se o perfil não puder ser salvo', async () => {
    mocks.saveProfile.mockRejectedValue(new Error('Falha de gravação'))
    show()
    await screen.findByDisplayValue('Perfil')
    await userEvent.upload(screen.getByLabelText('Foto do perfil'), new File(['image'], 'photo.png', { type: 'image/png' }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await screen.findByText('Falha de gravação')
    await waitFor(() => expect(mocks.removeAvatar).toHaveBeenCalledWith('user-a', 'user-a/new.png'))
    expect(mocks.removeAvatar).not.toHaveBeenCalledWith('user-a', 'user-a/old.png')
  })
})
