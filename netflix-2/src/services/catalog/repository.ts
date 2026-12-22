import { supabase } from '@/services/supabase/client'
import { episodeId } from '@/types/domain'
import type { Series, Season, Episode } from '@/types/domain'

interface OriginalEpisode { numero: number; titulo: string; descricao: string; duracao: string; youtubeId: string }
interface OriginalSeason { numero: number; titulo: string; episodios: OriginalEpisode[] }
interface OriginalSeries {
  id: string; titulo: string; categoria: string; descricao: string; banner: string; capa: string
  capaFallback: string; destaque: boolean; temporadas: OriginalSeason[]
}
interface SeriesRow { id: string; title: string; category: string; description: string; banner: string; poster: string; poster_fallback: string | null; featured: boolean }
interface SeasonRow { id: string; series_id: string; number: number; title: string }
interface EpisodeRow { id: string; season_id: string; number: number; title: string; custom_title: string | null; description: string; duration_text: string | null; youtube_id: string | null }

export async function localCatalog(): Promise<Series[]> {
  const { default: data } = await import('@/data/catalog.json')
  return (data as OriginalSeries[]).map(s => ({
    id: s.id, title: s.titulo, category: s.categoria, description: s.descricao,
    banner: s.banner, poster: s.capa, posterFallback: s.capaFallback, featured: s.destaque,
    seasons: s.temporadas.map(t => ({
      id: `${s.id}:${t.numero}`, number: t.numero, title: t.titulo,
      episodes: t.episodios.map(e => ({
        id: episodeId(s.id, t.numero, e.numero), number: e.numero, title: e.titulo,
        customTitle: e.descricao || null, description: '',
        durationText: e.duracao === 'A definir' ? null : e.duracao, youtubeId: e.youtubeId || null,
      })),
    })),
  }))
}
async function fetchCatalog(): Promise<Series[]> {
  if (!supabase) return localCatalog()
  const [s, t] = await Promise.all([
    supabase.from('series').select('*'),
    supabase.from('seasons').select('*').order('number'),
  ])
  if (s.error) throw s.error
  if (t.error) throw t.error
  const episodes: EpisodeRow[] = []
  for (let offset = 0; ; offset += 1000) {
    const result = await supabase.from('episodes').select('*').order('id').range(offset, offset + 999)
    if (result.error) throw result.error
    episodes.push(...result.data as EpisodeRow[])
    if (result.data.length < 1000) break
  }
  const mapEpisode = (e: EpisodeRow): Episode => ({
    id: e.id, number: e.number, title: e.title, customTitle: e.custom_title,
    description: e.description, durationText: e.duration_text, youtubeId: e.youtube_id,
  })
  const seasons = t.data as SeasonRow[]
  return (s.data as SeriesRow[]).map(row => ({
    id: row.id, title: row.title, category: row.category, description: row.description,
    banner: row.banner, poster: row.poster, posterFallback: row.poster_fallback, featured: row.featured,
    seasons: seasons.filter(t => t.series_id === row.id).map((t): Season => ({
      id: t.id, number: t.number, title: t.title,
      episodes: episodes.filter(e => e.season_id === t.id).sort((a,b) => a.number-b.number).map(mapEpisode),
    })),
  }))
}
export async function getCatalog(): Promise<Series[]> {
  if (!supabase) return localCatalog()
  const cacheKey = 'netflix2-public-catalog-v1'
  try {
    const catalog = await fetchCatalog()
    try { localStorage.setItem(cacheKey, JSON.stringify(catalog)) } catch { /* armazenamento indisponível */ }
    return catalog
  } catch (error) {
    if (!navigator.onLine) {
      try {
        const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null') as Series[] | null
        if (Array.isArray(cached) && cached.every(s => typeof s.id === 'string' && Array.isArray(s.seasons))) return cached
      } catch { /* cache indisponível */ }
    }
    throw error
  }
}
export function assetUrl(path: string) {
  return path.startsWith('https://') || path.startsWith('/') ? path : '/' + path
}