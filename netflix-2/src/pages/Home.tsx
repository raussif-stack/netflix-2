import { useEffect, useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router'
import { motion } from 'motion/react'
import { useCatalog } from '@/app/providers/CatalogProvider'
import { useActivity } from '@/app/providers/ActivityProvider'
import { SeriesCard } from '@/components/cards/SeriesCard'
import { collections } from '@/features/catalog/collections'
import { assetUrl } from '@/services/catalog/repository'
import { findEpisode } from '@/types/domain'
import { BrandIntro } from '@/components/animations/BrandIntro'

function showIntro() {
  try {
    if (sessionStorage.getItem('netflix2-intro-seen')) return false
    sessionStorage.setItem('netflix2-intro-seen', '1')
    return true
  } catch { return false }
}
export default function Home() {
  const { series } = useCatalog()
  const { activity } = useActivity()
  const [params, setParams] = useSearchParams()
  const category = params.get('categoria') || ''
  const collection = collections.find(c => c.id === params.get('colecao'))
  const [intro, setIntro] = useState(showIntro)
  const complete = useCallback(() => setIntro(false), [])
  useEffect(() => { if (collection) document.getElementById('catalogo')?.scrollIntoView({ block: 'start' }) }, [collection])
  const featured = series.find(s => s.featured) || series[0]
  const categories = [...new Set(series.map(s => s.category))]
  const continuing = activity.history.map(h => findEpisode(series, h.episodeId)).filter(x => x && Boolean(activity.progress[x.episode.id]?.seconds) && !activity.progress[x.episode.id]?.completed).slice(0, 4)
  return <>
    {intro && <BrandIntro onComplete={complete} />}
    {featured && <section className="hero" style={{ backgroundImage: 'linear-gradient(90deg, rgba(10,10,14,.99), rgba(10,10,14,.91) 30%, rgba(10,10,14,.38) 58%, rgba(10,10,14,.08) 80%), linear-gradient(0deg, rgba(10,10,14,.7), transparent 45%), url("' + assetUrl(featured.banner) + '")' }}>
      <motion.div className="hero-content" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45 }}>
        <p className="eyebrow">SÉRIE EM DESTAQUE</p>
        <h1>{featured.title}</h1>
        <p className="hero-category">{featured.category}</p>
        <p>{featured.description}</p>
        <Link className="button primary" to={'/serie/' + encodeURIComponent(featured.id)}>Explorar série <span aria-hidden="true">→</span></Link>
      </motion.div>
    </section>}
    <div className="content-wrap">
      {continuing.length > 0 && <section className="section">
        <div className="section-heading"><h2>Continuar assistindo</h2></div>
        <div className="continue-grid">{continuing.map(item => item && <Link className="continue-card" key={item.episode.id}
          to={'/assistir/' + encodeURIComponent(item.series.id) + '/' + encodeURIComponent(item.episode.id)}>
          <strong>{item.series.title}</strong><span>{item.episode.customTitle || item.episode.title}</span>
          <small>{activity.progress[item.episode.id]?.seconds ? 'Retomar reprodução' : 'Abrir episódio'} →</small>
        </Link>)}</div>
      </section>}
      <section className="section" id="catalogo">
        <div className="section-heading"><div><p className="eyebrow">BIBLIOTECA</p><h2>Explore o catálogo</h2></div><span className="muted">{series.length} séries</span></div>
        <div className="filters" aria-label="Filtrar por categoria">
          {['', ...categories].map(c => <button key={c} aria-pressed={!collection && category === c} onClick={() => setParams(c ? { categoria: c } : {})}>{c || 'Todas'}</button>)}
        </div>
        <div className="series-grid">{series.filter(s => (!category || s.category === category) && (!collection || collection.categories.includes(s.category))).map(s => <SeriesCard key={s.id} series={s} />)}</div>
      </section>
      <section className="section collections-section">
        <div className="section-heading"><div><p className="eyebrow">EXPLORE POR ASSUNTO</p><h2>Coleções</h2></div></div>
        <div className="collections-grid">{collections.map(c => {
          const items = series.filter(s => c.categories.includes(s.category))
          if (!items.length) return null
          return <button className="collection-card" key={c.id} onClick={() => setParams({ colecao: c.id })}>
            <span className="collection-art">{items.slice(0, 3).map(s => <img key={s.id} src={assetUrl(s.poster)} alt="" loading="lazy" />)}</span>
            <strong>{c.title}</strong><span>{c.description}</span><small>Ver {items.length} {items.length === 1 ? 'série' : 'séries'} →</small>
          </button>
        })}</div>
      </section>
    </div>
  </>
}