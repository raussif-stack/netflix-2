import { Link } from 'react-router'
import { useActivity } from '@/app/providers/ActivityProvider'
import { assetUrl } from '@/services/catalog/repository'
import { useNeonBorder } from '@/components/common/useNeonBorder'
import type { Episode } from '@/types/domain'

export function EpisodeCard({ episode, seriesId, fallback }: { episode: Episode; seriesId: string; fallback: string }) {
  const { activity, toggleEpisodeFavorite, ready } = useActivity()
  const neon = useNeonBorder<HTMLElement>()
  const progress = activity.progress[episode.id]
  const saved = activity.episodeFavorites.includes(episode.id)
  const image = episode.youtubeId ? 'https://i.ytimg.com/vi/' + episode.youtubeId + '/hqdefault.jpg' : assetUrl(fallback)
  return <article id={'ep-' + episode.id} ref={neon.ref} className="episode-card neon-border"
    data-neon-active={neon.visible} data-revealed={neon.seen}>
    <Link className="episode-card-link" to={'/assistir/' + encodeURIComponent(seriesId) + '/' + encodeURIComponent(episode.id)}>
      <div className="episode-card-art">
        <img loading="lazy" src={image} alt="" onError={e => {
          if (!e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = '1'; e.currentTarget.src = assetUrl(fallback) }
        }} />
        {progress && progress.duration > 0 && <progress value={progress.seconds} max={progress.duration} aria-label="Progresso do episódio" />}
      </div>
      <div className="episode-card-copy">
        <p className="eyebrow">EP {String(episode.number).padStart(3, '0')}{episode.durationText && ' · ' + episode.durationText}</p>
        <h3>{episode.customTitle || episode.title}</h3>
        <span className="muted">{progress?.completed ? 'Assistido' : progress?.seconds ? 'Em andamento' : episode.youtubeId ? 'Assistir →' : 'Vídeo indisponível'}</span>
      </div>
    </Link>
    <button type="button" className="small-button episode-save" disabled={!ready} aria-pressed={saved}
      onClick={() => toggleEpisodeFavorite(episode.id)}>{saved ? '✓ Salvo' : '+ Salvar episódio'}</button>
  </article>
}
