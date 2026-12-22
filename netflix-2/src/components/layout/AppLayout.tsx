import { PageMetadata } from '@/components/layout/PageMetadata'
import { PwaUpdate } from '@/components/layout/PwaUpdate'
import { BackToTop } from '@/components/layout/BackToTop'
import type { ReactNode, FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { useTheme } from '@/app/providers/ThemeProvider'
import { useAuth } from '@/app/providers/AuthProvider'
import { useActivity } from '@/app/providers/ActivityProvider'
import { StudioIcon } from '@/components/common/StudioIcon'
import { MotionAtmosphere } from '@/components/animations/MotionAtmosphere'
import { useMotionPreference } from '@/app/providers/MotionPreferenceProvider'

export function AppLayout({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme()
  const { user, admin } = useAuth()
  const { reduced, setPreference } = useMotionPreference()
  const { error, dismissError, ready } = useActivity()
  const navigate = useNavigate()
  const location = useLocation()
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const q = String(form.get('q') || '').trim()
    if (q) navigate('/buscar?q=' + encodeURIComponent(q))
  }
  return <>
    <MotionAtmosphere />
    <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
    <header className="site-header">
      <Link className="brand header-brand" to="/" aria-label="NETFLIX 2% — início"><i className="brand-mark" aria-hidden="true" /> <span className="brand-word">NETFLIX <b>2%</b></span></Link>
      <nav aria-label="Navegação principal">
        <NavLink to="/" end>Início</NavLink>
        <NavLink to="/minha-lista">Minha lista</NavLink>
        <NavLink to="/historico">Histórico</NavLink>
      </nav>
      <form className="search-box" role="search" onSubmit={search} key={location.pathname + location.search}>
        <label className="sr-only" htmlFor="site-search">Pesquisar séries e episódios</label>
        <input id="site-search" name="q" type="search" placeholder="Pesquisar" defaultValue={location.pathname === '/buscar' ? new URLSearchParams(location.search).get('q') || '' : ''} />
        <button aria-label="Pesquisar" type="submit"><StudioIcon name="search" size={19} /></button>
      </form>
      <div className="header-actions">
        <button className="icon-button motion-toggle" type="button" aria-pressed={!reduced}
          aria-label={reduced ? 'Ativar animações' : 'Reduzir animações'}
          title={reduced ? 'Ativar animações' : 'Reduzir animações'}
          onClick={() => setPreference(reduced ? 'full' : 'reduced')}>
          <StudioIcon name={reduced ? 'play' : 'spark'} size={19} />
        </button>
        <button className="icon-button" type="button" onClick={toggleTheme} disabled={!ready} aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}><StudioIcon name={theme === 'dark' ? 'moon' : 'sun'} size={19} /></button>
        <Link className="account-link" to={user ? '/perfil' : '/login'}><StudioIcon name="user" size={18} />{user ? 'Perfil' : 'Entrar'}</Link>
        {admin && <Link to="/admin">Admin</Link>}
      </div>
    </header>
    {error && <div className="notice" role="alert">{error} <button onClick={dismissError}>Fechar</button></div>}
    <PageMetadata /><PwaUpdate /><main id="conteudo" key={location.pathname} className="page-enter">{children}</main>
    <footer className="site-footer"><Link className="brand" to="/">NETFLIX <span>2%</span></Link><span>Plataforma de séries e episódios</span></footer>
    <BackToTop />
  </>
}
