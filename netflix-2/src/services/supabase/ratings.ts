import { supabase } from '@/services/supabase/client'

export type RatingKind = 'series' | 'episode'
export interface RatingSummary { average: number; count: number }
export const ratingKey = (kind: RatingKind, id: string) => kind + ':' + id
export const ratingPercent = (average: number) => Math.round(average * 20)

export async function loadRatings(userId?: string) {
  if (!supabase) return { summaries: {} as Record<string, RatingSummary>, mine: {} as Record<string, number> }
  const { data, error } = await supabase.rpc('rating_summaries')
  if (error) throw new Error('Não foi possível carregar as avaliações.')
  const summaries: Record<string, RatingSummary> = {}
  for (const row of data as { kind: RatingKind; target_id: string; average: number; vote_count: number }[]) {
    summaries[ratingKey(row.kind, row.target_id)] = { average: Number(row.average), count: Number(row.vote_count) }
  }
  const mine: Record<string, number> = {}
  if (userId) {
    const [series, episodes] = await Promise.all([
      supabase.from('series_ratings').select('series_id,stars').eq('user_id', userId),
      supabase.from('episode_ratings').select('episode_id,stars').eq('user_id', userId),
    ])
    if (series.error || episodes.error) throw new Error('Não foi possível carregar seu voto.')
    for (const row of series.data as { series_id: string; stars: number }[]) mine[ratingKey('series', row.series_id)] = row.stars
    for (const row of episodes.data as { episode_id: string; stars: number }[]) mine[ratingKey('episode', row.episode_id)] = row.stars
  }
  return { summaries, mine }
}

export async function saveRating(userId: string, kind: RatingKind, id: string, stars: number) {
  if (!supabase) throw new Error('Supabase não configurado.')
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new Error('Escolha de 1 a 5 estrelas.')
  const row = { user_id: userId, stars, updated_at: new Date().toISOString() }
  const result = kind === 'series'
    ? await supabase.from('series_ratings').upsert({ ...row, series_id: id })
    : await supabase.from('episode_ratings').upsert({ ...row, episode_id: id })
  if (result.error) throw new Error('Não foi possível salvar sua avaliação.')
}
