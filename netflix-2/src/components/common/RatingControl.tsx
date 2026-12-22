import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/app/providers/AuthProvider'
import { useRatings } from '@/app/providers/RatingsProvider'
import { ratingKey, ratingPercent, type RatingKind } from '@/services/supabase/ratings'

export function RatingControl({ kind, id, title }: { kind: RatingKind; id: string; title: string }) {
  const { user } = useAuth()
  const { summaries, mine, ready, saving, error, vote } = useRatings()
  const [hover, setHover] = useState(0)
  const [login, setLogin] = useState(false)
  const key = ratingKey(kind, id), summary = summaries[key], own = mine[key] || 0
  const filled = hover || own || (summary ? Math.round(summary.average) : 0)
  return <div className="rating-control" role="group" aria-label={'Avaliação de ' + title}>
    <div className="rating-stars" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map(stars => <button key={stars} type="button" aria-label={'Avaliar ' + title + ' com ' + stars + (stars === 1 ? ' estrela' : ' estrelas')}
        aria-pressed={own === stars} data-filled={stars <= filled} disabled={Boolean(saving) || (Boolean(user) && !ready)}
        onMouseEnter={() => setHover(stars)} onFocus={() => setHover(stars)} onBlur={() => setHover(0)} onClick={() => {
          if (!user) { setLogin(true); return }
          void vote(kind, id, stars)
        }}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m12 2.8 2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.36l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93L12 2.8Z" /></svg>
      </button>)}
    </div>
    <small>{error?.key === 'load' ? 'Avaliações indisponíveis' : summary ? ratingPercent(summary.average) + '% · ' + summary.count + (summary.count === 1 ? ' voto' : ' votos') : ready ? 'Sem votos' : 'Avaliações'}</small>
    {login && !user && <span className="rating-message"> <Link to="/login">Entre</Link> para avaliar.</span>}
    {error?.key === key && <span className="rating-message" role="alert">{error.message}</span>}
  </div>
}
