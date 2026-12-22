import { Navigate, useSearchParams } from 'react-router'
import { useCatalog } from '@/app/providers/CatalogProvider'
import { episodeId } from '@/types/domain'

export default function Legacy({ watch }: { watch: boolean }) {
  const [q] = useSearchParams()
  const { series } = useCatalog()
  const s = series.find(x => x.id === q.get('id'))
  if (!s) return <Navigate to="/" replace />
  if (!watch) return <Navigate to={'/serie/' + encodeURIComponent(s.id)} replace />
  const season = Number(q.get('temporada') || 1), number = Number(q.get('episodio') || 1)
  const id = episodeId(s.id, season, number)
  return <Navigate to={'/assistir/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(id)} replace />
}