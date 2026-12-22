import { episodeId } from '@/types/domain'
import type { Activity } from '@/types/domain'

interface LegacyVisit { serieId: string; temporada: number; episodio: number; acessadoEm: number }
interface LegacyProgress { currentTime: number; duration: number; status: string; atualizadoEm: number }
export function readLegacyActivity(base: Activity, storage: Storage): Activity {
  function read<T>(key: string, fallback: T): T {
    try { return JSON.parse(storage.getItem(key) || 'null') as T || fallback } catch { return fallback }
  }
  const visits = read<LegacyVisit[]>('netflix2-watch-history', [])
  const progress = read<Record<string, LegacyProgress>>('netflix2-episode-progress-v1', {})
  const auto = read<boolean>('netflix2-auto-next-v1', false)
  return {
    ...base,
    episodeFavorites: read<string[]>('netflix2-episode-favorites-v1', []).map(key => { const [id, season, number] = key.split(':'); return episodeId(id, Number(season), Number(number)) }),
    preferences: { ...base.preferences, autoplay: auto === true },
    history: Array.isArray(visits) ? visits.filter(v => v && typeof v.serieId === 'string' && Number.isFinite(Number(v.acessadoEm))).map(v => ({
      episodeId: episodeId(v.serieId, Number(v.temporada), Number(v.episodio)),
      lastAccessed: new Date(Number(v.acessadoEm)).toISOString(),
    })) : [],
    progress: Object.fromEntries(Object.entries(progress || {}).flatMap(([key, value]) => {
      const [series, season, number] = key.split(':')
      if (!series || !Number.isInteger(Number(season)) || !Number.isInteger(Number(number)) || !value) return []
      const id = episodeId(series, Number(season), Number(number))
      const time = Number(value.atualizadoEm)
      return [[id, { episodeId: id, seconds: Math.max(0, Number(value.currentTime) || 0),
        duration: Math.max(0, Number(value.duration) || 0), completed: value.status === 'completed',
        updatedAt: new Date(Number.isFinite(time) && time > 0 && time < 8640000000000000 ? time : 0).toISOString() }]]
    })),
  }
}