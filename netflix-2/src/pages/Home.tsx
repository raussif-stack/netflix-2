import { useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useCatalog } from '@/app/providers/CatalogProvider'
import { useActivity } from '@/app/providers/ActivityProvider'
import { SeriesCard } from '@/components/cards/SeriesCard'
import { assetUrl } from '@/services/catalog/repository'
import { Carousel } from '@/components/common/Carousel'
import { findEpisode } from '@/types/domain'
import { BrandIntro } from '@/components/animations/BrandIntro'
import { FeaturedStage } from '@/components/featured/FeaturedStage'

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
  const [intro, setIntro] = useState(showIntro)
  const complete = useCallback(() => setIntro(false), [])
  const categories = [...new Set(series.map(s => s.category))]
  const continuing = activity.history.map(h => findEpisode(series, h.episodeId)).filter(x => x && Boolean(activity.progress[x.episode.id]?.seconds) && !activity.progress[x.episode.id]?.completed)
  return <>
    {intro && <BrandIntro onComplete={complete} />}
    <FeaturedStage series={series} />
    <div className="content-wrap">
      {continuing.length > 0 && <section className="section">
        <div className="section-heading"><h2>Continuar assistindo</h2></div>
        <Carousel label="Continuar assistindo" className="continue-carousel">{continuing.map(item => item && <Link className="continue-card" key={item.episode.id}
          to={'/assistir/' + encodeURIComponent(item.series.id) + '/' + encodeURIComponent(item.episode.id)}>
          <div className="continue-art"><img loading="lazy" alt="" src={item.episode.youtubeId ? 'https://i.ytimg.com/vi/' + item.episode.youtubeId + '/hqdefault.jpg' : assetUrl(item.series.poster)}
            onError={e => { if (!e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = '1'; e.currentTarget.src = assetUrl(item.series.poster) } }} />
            <progress value={activity.progress[item.episode.id].seconds} max={activity.progress[item.episode.id].duration || 1} aria-label="Progresso do episódio" />
          </div>
          <strong>{item.series.title}</strong><span>{item.episode.customTitle || item.episode.title}</span>
          <small>{activity.progress[item.episode.id]?.seconds ? 'Retomar reprodução' : 'Abrir episódio'} →</small>
        </Link>)}</Carousel>
      </section>}
      <section className="section" id="catalogo">
        <div className="section-heading"><div><p className="eyebrow">BIBLIOTECA</p><h2>Explore o catálogo</h2></div><span className="section-count">{String(series.length).padStart(2, '0')} séries</span></div>
        <div className="filters" aria-label="Filtrar por categoria">
          {['', ...categories].map(c => <button key={c} aria-pressed={category === c} onClick={() => setParams(c ? { categoria: c } : {})}>{c || 'Todas'}</button>)}
        </div>
        <Carousel label="Catálogo" className="catalog-carousel">
          {series.filter(s => !category || s.category === category).map(s => <SeriesCard key={s.id} series={s} />)}
        </Carousel>
      </section>
    </div>
  </>
}
