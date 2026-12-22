import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'

const Home = lazy(() => import('@/pages/Home'))
const PlannedPage = lazy(() => import('@/pages/PlannedPage'))

export function AppRoutes() {
  return (
    <AppLayout>
      <Suspense fallback={<p role="status">Carregando…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/serie/:slug" element={<PlannedPage title="Série" />} />
          <Route path="/assistir/:serieId/:episodioId" element={<PlannedPage title="Reprodução" />} />
          <Route path="/login" element={<PlannedPage title="Login" />} />
          <Route path="/cadastro" element={<PlannedPage title="Cadastro" />} />
          <Route path="/recuperar-senha" element={<PlannedPage title="Recuperar senha" />} />
          <Route path="/perfil" element={<PlannedPage title="Perfil" />} />
          <Route path="/minha-lista" element={<PlannedPage title="Minha lista" />} />
          <Route path="/historico" element={<PlannedPage title="Histórico" />} />
          <Route path="/admin" element={<PlannedPage title="Administração" />} />
          <Route path="*" element={<PlannedPage title="Página não encontrada" missing />} />
        </Routes>
      </Suspense>
    </AppLayout>
  )
}

