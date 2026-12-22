import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useCatalog } from '@/app/providers/CatalogProvider'
import { useActivity } from '@/app/providers/ActivityProvider'
import { assetUrl } from '@/services/catalog/repository'
import { EpisodeCard } from '@/components/cards/EpisodeCard'
import { Carousel } from '@/components/common/Carousel'
import { RatingControl } from '@/components/common/RatingControl'

export default function Series() {
  const { slug } = useParams()
  const { series } = useCatalog()
  const { activity, toggleFavorite, ready } = useActivity()
  const item = series.find(s => s.id === slug)
  const [seasonNumber, setSeasonNumber] = useState(0)
  const [reverse, setReverse] = useState(false)
  const [jump, setJump] = useState('')
  const [message, setMessage] = useState('')
  if (!item) return <section className="foundation"><h1>Série não encontrada</h1><Link to="/">Voltar</Link></section>
  const season = item.seasons.find(t => t.number === seasonNumber) || item.seasons[0]
  const saved = activity.favorites.includes(item.id)
  const episodes = [...(season?.episodes || [])].sort((a,b) => reverse ? b.number-a.number : a.number-b.number)
  function goToEpisode() {
    const target = episodes.find(e => e.number === Number(jump))
    if (!target) { setMessage('Número de episódio não encontrado.'); return }
    setMessage('')
    document.getElementById('ep-' + target.id)?.scrollIntoView({ block: 'center', inline: 'center' })
  }
  return <>
    <section className="series-banner">
      <div className="series-banner-art" aria-hidden="true" style={{ backgroundImage: 'linear-gradient(0deg, rgba(10,10,14,.9), rgba(10,10,14,.15)), url("' + assetUrl(item.banner) + '")' }} />
      <div><Link to="/" className="back-link">← Catálogo</Link><p className="eyebrow">{item.category}</p><h1>{item.title}</h1></div>
      <div className="banner-rating"><RatingControl kind="series" id={item.id} title={item.title} /></div>
    </section>
    <div className="content-wrap">
      <div className="series-description"><img src={assetUrl(item.poster)} alt={'Capa de ' + item.title} />
        <div><p>{item.description}</p><button className="button secondary" disabled={!ready} aria-pressed={saved} onClick={() => toggleFavorite(item.id)}>{saved ? '✓ Na minha lista' : '+ Minha lista'}</button></div>
      </div>
      <section className="section">
        <div className="section-heading"><h2>Episódios</h2></div>
        <div className="filters episode-filters">
          <label>Temporada <select value={season?.number || ''} onChange={e => setSeasonNumber(Number(e.target.value))}>{item.seasons.map(t => <option key={t.id} value={t.number}>{t.title}</option>)}</select></label>
          <button onClick={() => setReverse(v => !v)}>{reverse ? 'Decrescente ↓' : 'Crescente ↑'}</button>
          <form onSubmit={e => { e.preventDefault(); goToEpisode() }}><label>Ir ao episódio <input type="number" min="1" value={jump} onChange={e => setJump(e.target.value)} required /></label><button>Ir</button></form>
        </div>
        {message && <p role="status">{message}</p>}
        <Carousel label="Episódios da temporada" className="episode-carousel">
          {episodes.map(e => <EpisodeCard key={e.id} episode={e} seriesId={item.id} fallback={item.posterFallback || item.poster} />)}
        </Carousel>
      </section>
    </div>
  </>
}
