import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { useCatalog } from '@/app/providers/CatalogProvider'

const Legacy = lazy(() => import('@/pages/Legacy'))
const Home = lazy(() => import('@/pages/Home'))
const Series = lazy(() => import('@/pages/Series'))
const Watch = lazy(() => import('@/pages/Watch'))
const Search = lazy(() => import('@/pages/Search'))
const Account = lazy(() => import('@/pages/Account'))
const Library = lazy(() => import('@/pages/Library'))
const Admin = lazy(() => import('@/pages/Admin'))

export function AppRoutes() {
  const { loading, error, reload } = useCatalog()
  return <AppLayout>
    {loading ? <p className="notice" role="status">Carregando catálogo…</p> :
      error ? <div className="notice" role="alert">{error} <button onClick={reload}>Tentar novamente</button></div> :
      <Suspense fallback={<p className="notice" role="status">Carregando página…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/pages/serie.html" element={<Legacy watch={false} />} />
          <Route path="/pages/assistir.html" element={<Legacy watch />} />
          <Route path="/serie/:slug" element={<Series />} />
          <Route path="/assistir/:serieId/:episodioId" element={<Watch />} />
          <Route path="/buscar" element={<Search />} />
          <Route path="/login" element={<Account mode="login" />} />
          <Route path="/cadastro" element={<Account mode="register" />} />
          <Route path="/recuperar-senha" element={<Account mode="recover" />} />
          <Route path="/redefinir-senha" element={<Account mode="reset" />} />
          <Route path="/perfil" element={<Account mode="profile" />} />
          <Route path="/minha-lista" element={<Library mode="favorites" />} />
          <Route path="/historico" element={<Library mode="history" />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<section className="foundation"><h1>Página não encontrada</h1><a href="/">Voltar ao início</a></section>} />
        </Routes>
      </Suspense>}
  </AppLayout>
}