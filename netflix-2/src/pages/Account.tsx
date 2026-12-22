import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '@/app/providers/AuthProvider'
import { supabase } from '@/services/supabase/client'
import { getProfile, saveProfile } from '@/services/supabase/activity'
import { removeAvatar, signedAvatar, uploadAvatar } from '@/services/supabase/avatars'
import { AvatarPicker } from '@/components/common/AvatarPicker'

type Mode = 'login' | 'register' | 'recover' | 'reset' | 'profile'
const titles: Record<Mode, string> = { login: 'Entrar', register: 'Criar conta', recover: 'Recuperar senha', reset: 'Definir nova senha', profile: 'Meu perfil' }
export default function Account({ mode }: { mode: Mode }) {
  const { user, loading } = useAuth()
  const userId = user?.id
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState<string | null>(null)
  const [avatarPath, setAvatarPath] = useState<string | null>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarRemoved, setAvatarRemoved] = useState(false)
  useEffect(() => {
    setMessage('')
    if (mode === 'profile' && userId && supabase) {
      let active = true
      void getProfile(userId).then(async p => {
        if (!active) return
        setName(p?.display_name || ''); setAvatarPath(p?.avatar_path || null)
        setAvatarFile(null); setAvatarRemoved(false)
        if (p?.avatar_path) {
          const url = await signedAvatar(p.avatar_path)
          if (active) setAvatar(url)
        } else setAvatar(p?.avatar_url && /^https:\/\//i.test(p.avatar_url) ? p.avatar_url : null)
      }).catch(() => { if (active) setMessage('Não foi possível carregar o perfil.') })
      return () => { active = false }
    }
  }, [mode, userId])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!supabase) return
    const form = new FormData(e.currentTarget)
    const email = String(form.get('email') || '')
    const password = String(form.get('password') || '')
    setBusy(true); setMessage('')
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        navigate('/perfil')
      } else if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + '/perfil' } })
        if (error) throw error
        if (data.session) navigate('/perfil')
        else setMessage('Confira seu e-mail para confirmar o cadastro.')
      } else if (mode === 'recover') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/redefinir-senha' })
        if (error) throw error
        setMessage('Se o endereço estiver cadastrado, você receberá um link de recuperação.')
      } else if (mode === 'reset') {
        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error
        setMessage('Senha atualizada.')
      } else if (user) {
        let uploaded: string | null = null
        try {
          if (avatarFile) uploaded = await uploadAvatar(user.id, avatarFile)
          await saveProfile({
            id: user.id, display_name: name.trim() || null,
            avatar_url: uploaded || avatarRemoved ? null : avatarPath ? null : avatar,
            ...(uploaded || avatarRemoved ? { avatar_path: uploaded } : avatarPath ? { avatar_path: avatarPath } : {}),
          })
        } catch (err) {
          if (uploaded) await removeAvatar(user.id, uploaded).catch(() => {})
          throw err
        }
        if ((uploaded || avatarRemoved) && avatarPath) await removeAvatar(user.id, avatarPath).catch(() => {})
        if (uploaded) {
          setAvatarPath(uploaded)
          try { setAvatar(await signedAvatar(uploaded)) } catch { setAvatar(null) }
        } else if (avatarRemoved) { setAvatar(null); setAvatarPath(null) }
        setAvatarFile(null); setAvatarRemoved(false)
        setMessage('Perfil salvo.')
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível concluir a operação.')
    } finally { setBusy(false) }
  }
  async function logout() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) setMessage(error.message)
    else navigate('/')
  }
  if (loading) return <p className="notice" role="status">Verificando sessão…</p>
  if (!supabase) return <section className="form-page"><h1>{titles[mode]}</h1><p>Configure o Supabase para habilitar contas.</p><Link to="/">Voltar ao catálogo</Link></section>
  if ((mode === 'profile' || mode === 'reset') && !user) return <section className="form-page"><h1>Entre para continuar</h1><Link to="/login">Entrar</Link></section>
  return <section className="form-page"><p className="eyebrow">CONTA</p><h1>{titles[mode]}</h1>
    <form onSubmit={submit}>
      {['login','register','recover'].includes(mode) && <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>}
      {['login','register','reset'].includes(mode) && <label>Senha<input name="password" type="password" minLength={mode === 'login' ? 1 : 8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /></label>}
      {mode === 'profile' && <>
        <p className="muted">{user?.email}</p>
        <label>Nome de exibição<input value={name} maxLength={80} onChange={e => setName(e.target.value)} /></label>
        <AvatarPicker existing={avatar} file={avatarFile} removed={avatarRemoved}
          onChange={file => { setAvatarFile(file); setAvatarRemoved(false) }}
          onRemove={() => { setAvatarFile(null); setAvatarRemoved(true) }} />
      </>}
      <button className="button primary" disabled={busy}>{busy ? 'Aguarde…' : mode === 'profile' || mode === 'reset' ? 'Salvar' : titles[mode]}</button>
    </form>
    {message && <p role="status" className="notice">{message}</p>}
    <div className="form-links">
      {mode === 'login' && <><Link to="/cadastro">Criar conta</Link><Link to="/recuperar-senha">Esqueci a senha</Link></>}
      {mode !== 'login' && mode !== 'profile' && <Link to="/login">Voltar ao login</Link>}
      {mode === 'profile' && <button className="button secondary" onClick={() => void logout()}>Sair</button>}
    </div>
  </section>
}
