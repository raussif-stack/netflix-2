import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '@/app/providers/AuthProvider'
import { loadRatings, saveRating, ratingKey, type RatingKind, type RatingSummary } from '@/services/supabase/ratings'

interface RatingsContextValue {
  summaries: Record<string, RatingSummary>; mine: Record<string, number>; ready: boolean; saving: string | null
  error: { key: string; message: string } | null; vote: (kind: RatingKind, id: string, stars: number) => Promise<void>
}
const RatingsContext = createContext<RatingsContextValue | null>(null)

export function RatingsProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const [data, setData] = useState<{ summaries: Record<string, RatingSummary>; mine: Record<string, number> }>({ summaries: {}, mine: {} })
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<RatingsContextValue['error']>(null)
  const userId = user?.id
  const currentUser = useRef(userId)
  currentUser.current = userId
  const busy = useRef(false)
  useEffect(() => {
    if (loading) return
    let active = true
    setReady(false); setError(null); setData({ summaries: {}, mine: {} })
    void loadRatings(userId).then(result => { if (active) { setData(result); setReady(true) } })
      .catch(() => { if (active) setError({ key: 'load', message: 'Avaliações indisponíveis no momento.' }) })
    return () => { active = false }
  }, [userId, loading])
  async function vote(kind: RatingKind, id: string, stars: number) {
    if (!userId || !ready || busy.current) return
    const key = ratingKey(kind, id)
    busy.current = true; setSaving(key); setError(null)
    try {
      await saveRating(userId, kind, id, stars)
      if (currentUser.current !== userId) return
      setData(old => {
        const previous = old.mine[key] || 0, summary = old.summaries[key] || { average: 0, count: 0 }
        const count = summary.count + (previous ? 0 : 1)
        return { mine: { ...old.mine, [key]: stars }, summaries: { ...old.summaries,
          [key]: { count, average: (summary.average * summary.count - previous + stars) / count } } }
      })
      try {
        const fresh = await loadRatings(userId)
        if (currentUser.current === userId) setData(fresh)
      } catch { /* o voto já foi salvo */ }
    } catch {
      if (currentUser.current === userId) setError({ key, message: 'Não foi possível salvar seu voto. Tente novamente.' })
    } finally { busy.current = false; setSaving(null) }
  }
  return <RatingsContext.Provider value={{ ...data, ready, saving, error, vote }}>{children}</RatingsContext.Provider>
}
export function useRatings() {
  const value = useContext(RatingsContext)
  if (!value) throw new Error('RatingsProvider ausente')
  return value
}
