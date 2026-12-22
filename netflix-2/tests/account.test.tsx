import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import Account from '@/pages/Account'

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(), signUp: vi.fn(), resetPasswordForEmail: vi.fn(), updateUser: vi.fn(), signOut: vi.fn(),
}))
vi.mock('@/services/supabase/client', () => ({ supabase: { auth } }))
vi.mock('@/app/providers/AuthProvider', () => ({ useAuth: () => ({ user: null, loading: false, admin: false }) }))
vi.mock('@/services/supabase/activity', () => ({ getProfile: vi.fn(), saveProfile: vi.fn() }))

function show(mode: 'login' | 'register' | 'recover' | 'profile') {
  render(<MemoryRouter><Routes>
    <Route path="/" element={<Account mode={mode} />} />
    <Route path="/perfil" element={<p>Perfil aberto</p>} />
  </Routes></MemoryRouter>)
}
beforeEach(() => { vi.resetAllMocks() })
describe('conta com cliente Supabase simulado', () => {
  it('envia login e navega após sessão válida', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null })
    show('login')
    await userEvent.type(screen.getByLabelText('E-mail'), 'test@example.invalid')
    await userEvent.type(screen.getByLabelText('Senha'), 'test-password')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    await screen.findByText('Perfil aberto')
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'test@example.invalid', password: 'test-password' })
  })
  it('mostra erro de login sem navegar', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: new Error('Credenciais inválidas') })
    show('login')
    await userEvent.type(screen.getByLabelText('E-mail'), 'test@example.invalid')
    await userEvent.type(screen.getByLabelText('Senha'), 'invalid')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    await screen.findByText('Credenciais inválidas')
  })
  it('solicita recuperação com destino correto', async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: null })
    show('recover')
    await userEvent.type(screen.getByLabelText('E-mail'), 'test@example.invalid')
    await userEvent.click(screen.getByRole('button', { name: 'Recuperar senha' }))
    await screen.findByText(/Se o endereço estiver cadastrado/)
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('test@example.invalid', { redirectTo: window.location.origin + '/redefinir-senha' })
  })
  it('protege perfil sem sessão', () => {
    show('profile')
    expect(screen.getByRole('heading', { name: 'Entre para continuar' })).toBeTruthy()
  })
})