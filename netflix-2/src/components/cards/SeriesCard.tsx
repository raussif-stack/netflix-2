import { Link } from 'react-router'
import { motion } from 'motion/react'
import { useMotionPreference } from '@/app/providers/MotionPreferenceProvider'
import { assetUrl } from '@/services/catalog/repository'
import { useActivity } from '@/app/providers/ActivityProvider'
import type { Series } from '@/types/domain'
import { useNeonBorder } from '@/components/common/useNeonBorder'

export function SeriesCard({ series }: { series: Series }) {
  const { activity, toggleFavorite, ready } = useActivity()
  const saved = activity.favorites.includes(series.id)
  const count = series.seasons.reduce((n,t) => n + t.episodes.length, 0)
  const { reduced } = useMotionPreference()
  const neon = useNeonBorder<HTMLElement>()
  return <motion.article ref={neon.ref} className="series-card neon-border" data-neon-active={neon.visible}
    variants={{ hidden: { opacity: reduced ? 1 : 0, y: reduced ? 0 : 18 }, visible: { opacity: 1, y: 0, transition: { duration: reduced ? 0 : .55, ease: [.22, 1, .36, 1] } } }}
    whileHover={{ y: reduced ? 0 : -6 }} transition={{ duration: .25 }}>
    <Link to={'/serie/' + encodeURIComponent(series.id)} className="poster-link">
      <img loading="lazy" src={assetUrl(series.poster)} alt={'Capa de ' + series.title}
        onError={e => { if (series.posterFallback && !e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = '1'; e.currentTarget.src = assetUrl(series.posterFallback) } }} />
      <span className="poster-count" aria-hidden="true">{count} EP.</span>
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
