import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useCatalog } from '@/app/providers/CatalogProvider'
import { useActivity } from '@/app/providers/ActivityProvider'
import { findEpisode } from '@/types/domain'
import { YouTubePlayer } from '@/components/player/YouTubePlayer'

export default function Watch() {
  const { serieId, episodioId } = useParams()
  const { series } = useCatalog()
  const { activity, ready, recordVisit, recordProgress, setPreferences } = useActivity()
  const navigate = useNavigate()
  const location = useLocation()
  const found = findEpisode(series, episodioId || '')
  const visited = useRef('')
  useEffect(() => {
    if (ready && found && found.series.id === serieId && visited.current !== found.episode.id) {
      visited.current = found.episode.id
      recordVisit(found.episode.id)
    }
  }, [ready, found, serieId, recordVisit])
  if (!found || found.series.id !== serieId) return <section className="foundation"><h1>Episódio não encontrado</h1><Link to="/">Voltar ao catálogo</Link></section>
  const { series: item, episode } = found
  const all = item.seasons.flatMap(t => [...t.episodes].sort((a,b) => a.number-b.number))
  const index = all.findIndex(e => e.id === episode.id)
  const previous = all[index-1], next = all[index+1]
  const url = (id: string) => '/assistir/' + encodeURIComponent(item.id) + '/' + encodeURIComponent(id)
  const progress = activity.progress[episode.id]
  return <div className="content-wrap section watch-page">
    <Link className="back-link" to={'/serie/' + encodeURIComponent(item.id)}>← {item.title}</Link>
    <p className="eyebrow">{found.season.title} · {episode.title}</p>
    <h1>{episode.customTitle || episode.title}</h1>
    {episode.youtubeId ? ready && <YouTubePlayer videoId={episode.youtubeId} episodeId={episode.id} hasNext={Boolean(next?.youtubeId)} autoNext={activity.preferences.autoplay}
      initialSeconds={progress && !progress.completed ? progress.seconds : 0} autoplay={Boolean((location.state as { autoplay?: boolean } | null)?.autoplay)} onProgress={recordProgress}
      onEnded={() => { if (next?.youtubeId) navigate(url(next.id), { state: { autoplay: true } }) }} /> :
      <div className="player-shell player-error" role="status">Vídeo ainda não cadastrado.</div>}
    <div className="watch-controls">
      {previous && <Link className="button secondary" to={url(previous.id)}>← Anterior</Link>}
      {next && <Link className="button secondary" to={url(next.id)}>Próximo →</Link>}
    </div>
    <label className="checkbox"><input type="checkbox" checked={activity.preferences.autoplay} onChange={e => {
      setPreferences({ autoplay: e.target.checked })
    }} /> Avançar ao terminar</label>
    {episode.description && <p>{episode.description}</p>}
  </div>
}
