import { useState } from 'react'
import { Link } from 'react-router'
import { useCatalog } from '@/app/providers/CatalogProvider'
import { useActivity } from '@/app/providers/ActivityProvider'
import { SeriesCard } from '@/components/cards/SeriesCard'
import { EpisodeRow } from '@/components/cards/EpisodeRow'
import { EpisodeCard } from '@/components/cards/EpisodeCard'
import { findEpisode } from '@/types/domain'

export default function Library({ mode }: { mode: 'favorites' | 'history' }) {
  const { series } = useCatalog()
  const { activity, ready, clearHistory } = useActivity()
  const [tab, setTab] = useState<'series' | 'episodes'>('series')
  const favorites = series.filter(s => activity.favorites.includes(s.id))
  const episodes = activity.episodeFavorites.map(id => findEpisode(series, id)).filter(x => x !== undefined)
  return <div className="content-wrap section">
    <h1>{mode === 'favorites' ? 'Minha lista' : 'Histórico'}</h1>
    {!ready ? <p role="status">Carregando seus dados…</p> : mode === 'favorites' ? <>
      <div className="filters library-tabs">
        <button aria-pressed={tab === 'series'} onClick={() => setTab('series')}>Séries</button>
        <button aria-pressed={tab === 'episodes'} onClick={() => setTab('episodes')}>Episódios</button>
      </div>
      {tab === 'series' ? favorites.length ? <div className="series-grid">{favorites.map(s => <SeriesCard key={s.id} series={s} />)}</div> :
        <p>Sua lista está vazia. <Link to="/">Explorar catálogo</Link></p> :
        episodes.length ? <div className="episode-list">{episodes.map(item => <EpisodeRow key={item.episode.id} episode={item.episode} seriesId={item.series.id} fallback={item.series.posterFallback || item.series.poster} />)}</div> :
        <p>Nenhum episódio salvo. <Link to="/">Explorar catálogo</Link></p>}
    </> : activity.history.length ? <>
      <button className="button secondary" onClick={() => { if (window.confirm('Limpar o histórico de acessos? O progresso será mantido.')) clearHistory() }}>Limpar histórico</button>
      <div className="history-grid">{activity.history.map(h => {
        const item = findEpisode(series, h.episodeId)
        return item && <EpisodeCard key={h.episodeId} episode={item.episode} seriesId={item.series.id}
          fallback={item.series.posterFallback || item.series.poster} history={{ seriesTitle: item.series.title, date: h.lastAccessed }} />
      })}</div>
    </> : <p>Nenhum episódio no histórico. <Link to="/">Explorar catálogo</Link></p>}
  </div>
}
