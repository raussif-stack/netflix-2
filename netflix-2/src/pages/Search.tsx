import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useCatalog } from '@/app/providers/CatalogProvider'
import { searchCatalog } from '@/features/catalog/search'

export default function Search() {
  const [params] = useSearchParams()
  const q = params.get('q') || ''
  const { series } = useCatalog()
  const [type, setType] = useState('all')
  const [category, setCategory] = useState('all')
  const [availability, setAvailability] = useState('all')
  const [order, setOrder] = useState('relevance')
  const all = useMemo(() => searchCatalog(series, q), [series, q])
  const categories = [...new Set(series.map(s => s.category))]
  const results = all.filter(r => {
    if (type !== 'all' && r.type !== type) return false
    if (category !== 'all' && r.series.category !== category) return false
    const available = r.episodeId
      ? r.series.seasons.some(t => t.episodes.some(e => e.id === r.episodeId && Boolean(e.youtubeId)))
      : r.series.seasons.some(t => t.episodes.some(e => Boolean(e.youtubeId)))
    return availability === 'all' || (availability === 'available' ? available : !available)
  }).sort((a,b) => order === 'alphabetical' ? a.label.localeCompare(b.label, 'pt-BR') : b.score-a.score)
  return <div className="content-wrap section"><p className="eyebrow">PESQUISA</p><h1>Resultados para “{q}”</h1>
    <div className="filters search-filters">
      <label>Tipo <select value={type} onChange={e => setType(e.target.value)}><option value="all">Todos</option><option value="series">Séries</option><option value="episode">Episódios</option></select></label>
      <label>Categoria <select value={category} onChange={e => setCategory(e.target.value)}><option value="all">Todas</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Disponibilidade <select value={availability} onChange={e => setAvailability(e.target.value)}><option value="all">Todas</option><option value="available">Com vídeo</option><option value="unavailable">Sem vídeo</option></select></label>
      <label>Ordem <select value={order} onChange={e => setOrder(e.target.value)}><option value="relevance">Relevância</option><option value="alphabetical">Alfabética</option></select></label>
      <button onClick={() => { setType('all'); setCategory('all'); setAvailability('all'); setOrder('relevance') }}>Limpar filtros</button>
    </div>
    <p className="muted" role="status">{results.length} resultados</p>
    {!results.length && <p>Nenhum resultado. Tente outro termo ou ajuste os filtros.</p>}
    <div className="result-list">{results.map(r => <article key={r.episodeId || r.series.id}>
      <p className="eyebrow">{r.type === 'series' ? 'SÉRIE' : 'EPISÓDIO'} · {r.series.title}</p>
      <Link to={r.episodeId ? '/assistir/' + encodeURIComponent(r.series.id) + '/' + encodeURIComponent(r.episodeId) : '/serie/' + encodeURIComponent(r.series.id)}>{r.label} →</Link>
    </article>)}</div>
  </div>
}