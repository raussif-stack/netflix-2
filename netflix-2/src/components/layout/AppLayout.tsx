import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useTheme } from '@/app/providers/ThemeProvider'

export function AppLayout({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme()
  return (
    <>
      <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
      <header className="site-header">
        <Link className="brand" to="/" aria-label="NETFLIX 2% — início">NETFLIX <span>2%</span></Link>
        <button type="button" className="theme-button" onClick={toggleTheme}>
          {theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
        </button>
      </header>
      <main id="conteudo">{children}</main>
    </>
  )
}

