import { Link } from 'react-router'
import { assetUrl } from '@/services/catalog/repository'
import type { Episode } from '@/types/domain'
import { useActivity } from '@/app/providers/ActivityProvider'

export function EpisodeRow({ episode, seriesId, fallback }: { episode: Episode; seriesId: string; fallback: string }) {
  const { activity, toggleEpisodeFavorite, ready } = useActivity()
  const progress = activity.progress[episode.id]
  const label = 'Episódio ' + String(episode.number).padStart(3, '0')
  const image = episode.youtubeId ? 'https://i.ytimg.com/vi/' + episode.youtubeId + '/hqdefault.jpg' : assetUrl(fallback)
  return <article className="episode-row">
    <img loading="lazy" src={image} alt="" onError={e => {
      if (!e.currentTarget.dataset.fallback && episode.youtubeId) {
        e.currentTarget.dataset.fallback = '1'
        e.currentTarget.src = assetUrl(fallback)
      }
    }} />
    <div><p className="eyebrow">{label} {episode.durationText && ' · ' + episode.durationText}</p>
      <h3>{episode.customTitle || episode.title}</h3>
      {episode.description && <p>{episode.description}</p>}
      <p className="muted">{progress?.completed ? '✓ Assistido' : progress?.seconds ? 'Em andamento' : episode.youtubeId ? 'Disponível' : 'Vídeo indisponível'}</p>
      <button className="small-button" disabled={!ready} aria-pressed={activity.episodeFavorites.includes(episode.id)} onClick={() => toggleEpisodeFavorite(episode.id)}>{activity.episodeFavorites.includes(episode.id) ? '✓ Episódio salvo' : '+ Salvar episódio'}</button>
      {progress && progress.duration > 0 && <progress value={progress.seconds} max={progress.duration} aria-label="Progresso" />}
    </div>
    <Link className="button secondary" to={'/assistir/' + encodeURIComponent(seriesId) + '/' + encodeURIComponent(episode.id)}>{episode.youtubeId ? 'Assistir' : 'Detalhes'}</Link>
  </article>
}
