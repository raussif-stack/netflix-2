import { Link } from 'react-router'
import { useNeonBorder } from '@/components/common/useNeonBorder'
import { assetUrl } from '@/services/catalog/repository'
import type { Episode, Series, Progress } from '@/types/domain'

export function ContinueCard({ episode, series, progress }: { episode: Episode; series: Series; progress: Progress }) {
  const neon = useNeonBorder<HTMLAnchorElement>()
  const image = episode.youtubeId ? 'https://i.ytimg.com/vi/' + episode.youtubeId + '/hqdefault.jpg' : assetUrl(series.poster)
  return <Link ref={neon.ref} className="continue-card neon-border" data-neon-active={neon.visible}
    to={'/assistir/' + encodeURIComponent(series.id) + '/' + encodeURIComponent(episode.id)}>
    <div className="continue-art"><img loading="lazy" alt="" src={image} onError={e => {
      if (!e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = '1'; e.currentTarget.src = assetUrl(series.poster) }
    }} />
      {progress.duration > 0 && <progress value={progress.seconds} max={progress.duration} aria-label="Progresso do episódio" />}
    </div>
    <strong>{series.title}</strong><span>{episode.customTitle || episode.title}</span><small>Retomar reprodução →</small>
  </Link>
}
