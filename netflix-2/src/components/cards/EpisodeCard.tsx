import { Link } from 'react-router'
import { useActivity } from '@/app/providers/ActivityProvider'
import { assetUrl } from '@/services/catalog/repository'
import { useNeonBorder } from '@/components/common/useNeonBorder'
import { RatingControl } from '@/components/common/RatingControl'
import type { Episode } from '@/types/domain'

export function EpisodeCard({ episode, seriesId, fallback, history }: {
  episode: Episode; seriesId: string; fallback: string; history?: { seriesTitle: string; date: string }
}) {
  const { activity, toggleEpisodeFavorite, ready } = useActivity()
  const neon = useNeonBorder<HTMLElement>()
  const progress = activity.progress[episode.id]
  const saved = activity.episodeFavorites.includes(episode.id)
  const image = episode.youtubeId ? 'https://i.ytimg.com/vi/' + episode.youtubeId + '/hqdefault.jpg' : assetUrl(fallback)
  return <article id={'ep-' + episode.id} ref={neon.ref} className={'episode-card neon-border' + (history ? ' history-card' : '')}
    data-neon-active={neon.visible} data-revealed={neon.seen}>
    <Link className="episode-card-link" to={'/assistir/' + encodeURIComponent(seriesId) + '/' + encodeURIComponent(episode.id)}
      aria-label={history ? (episode.youtubeId ? 'Assistir novamente: ' : 'Ver detalhes: ') + (episode.customTitle || episode.title) : undefined}>
      <div className="episode-card-art">
        <img loading="lazy" src={image} alt="" onError={e => {
          if (!e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = '1'; e.currentTarget.src = assetUrl(fallback) }
        }} />
        {history && <span className="history-watch" aria-hidden="true">{episode.youtubeId ? 'Assistir novamente' : 'Ver detalhes'}</span>}
        {progress && progress.duration > 0 && <progress value={progress.seconds} max={progress.duration} aria-label="Progresso do episódio" />}
      </div>
      <div className="episode-card-copy">
        <p className="eyebrow">EP {String(episode.number).padStart(3, '0')}{episode.durationText && ' · ' + episode.durationText}</p>
        <h3>{episode.customTitle || episode.title}</h3>
        <span className="muted">{history ? history.seriesTitle + ' · ' + new Date(history.date).toLocaleDateString('pt-BR') : progress?.completed ? 'Assistido' : progress?.seconds ? 'Em andamento' : episode.youtubeId ? 'Assistir →' : 'Vídeo indisponível'}</span>
      </div>
    </Link>
    {!history && <div className="episode-card-actions"><button type="button" className="small-button episode-save" disabled={!ready} aria-pressed={saved}
      onClick={() => toggleEpisodeFavorite(episode.id)}>{saved ? '✓ Salvo' : '+ Salvar episódio'}</button>
      <RatingControl kind="episode" id={episode.id} title={episode.customTitle || episode.title} />
    </div>}
  </article>
}
