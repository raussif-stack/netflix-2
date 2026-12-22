import { Link } from 'react-router'
import { motion } from 'motion/react'
import { assetUrl } from '@/services/catalog/repository'
import { useActivity } from '@/app/providers/ActivityProvider'
import type { Series } from '@/types/domain'

export function SeriesCard({ series }: { series: Series }) {
  const { activity, toggleFavorite, ready } = useActivity()
  const saved = activity.favorites.includes(series.id)
  const count = series.seasons.reduce((n,t) => n + t.episodes.length, 0)
  return <motion.article className="series-card" whileHover={{ y: -4 }} transition={{ duration: .2 }}>
    <Link to={'/serie/' + encodeURIComponent(series.id)} className="poster-link">
      <img loading="lazy" src={assetUrl(series.poster)} alt={'Capa de ' + series.title}
        onError={e => { if (series.posterFallback && !e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = '1'; e.currentTarget.src = assetUrl(series.posterFallback) } }} />
    </Link>
    <div className="card-body">
      <p className="eyebrow">{series.category}</p>
      <h3><Link to={'/serie/' + encodeURIComponent(series.id)}>{series.title}</Link></h3>
      <div className="card-meta"><span>{count} episódios</span>
        <button className="small-button" type="button" disabled={!ready} aria-pressed={saved} onClick={() => toggleFavorite(series.id)}>{saved ? '✓ Salvo' : '+ Salvar'}</button>
      </div>
    </div>
  </motion.article>
}