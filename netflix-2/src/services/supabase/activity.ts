import { supabase } from '@/services/supabase/client'
import type { Activity, Progress, Preferences, Profile } from '@/types/domain'

function client() {
  if (!supabase) throw new Error('Supabase não configurado.')
  return supabase
}
function check(error: { message: string } | null) { if (error) throw new Error(error.message) }
export async function loadActivity(userId: string, defaults: Preferences): Promise<Activity> {
  const db = client()
  const [f, ef, h, p, pref] = await Promise.all([
    db.from('favorites').select('series_id').eq('user_id', userId),
    db.from('episode_favorites').select('episode_id').eq('user_id', userId),
    db.from('watch_history').select('episode_id,last_accessed').eq('user_id', userId).order('last_accessed', { ascending: false }),
    db.from('playback_progress').select('*').eq('user_id', userId),
    db.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
  ])
  for (const result of [f,ef,h,p,pref]) check(result.error)
  return {
    favorites: (f.data || []).map(r => r.series_id),
    episodeFavorites: (ef.data || []).map(r => r.episode_id),
    history: (h.data || []).map(r => ({ episodeId: r.episode_id, lastAccessed: r.last_accessed })),
    progress: Object.fromEntries((p.data || []).map(r => [r.episode_id, {
      episodeId: r.episode_id, seconds: r.seconds, duration: r.duration, completed: r.completed, updatedAt: r.updated_at,
    }])),
    preferences: pref.data ? { theme: pref.data.theme, autoplay: pref.data.autoplay } : defaults,
  }
}
export async function saveFavorite(userId: string, seriesId: string, add: boolean) {
  const db = client()
  const result = add
    ? await db.from('favorites').upsert({ user_id: userId, series_id: seriesId })
    : await db.from('favorites').delete().eq('user_id', userId).eq('series_id', seriesId)
  check(result.error)
}
export async function savePreferences(userId: string, preferences: Preferences) {
  const { error } = await client().from('user_preferences').upsert({ user_id: userId, ...preferences })
  check(error)
}
export async function saveHistory(userId: string, episodeId: string, time: string) {
  const { error } = await client().from('watch_history').upsert({ user_id: userId, episode_id: episodeId, last_accessed: time })
  check(error)
}
export async function saveProgress(userId: string, p: Progress) {
  const { error } = await client().from('playback_progress').upsert({
    user_id: userId, episode_id: p.episodeId, seconds: p.seconds, duration: p.duration,
    completed: p.completed, updated_at: p.updatedAt,
  })
  check(error)
}
export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await client().from('profiles').select('*').eq('id', userId).maybeSingle()
  check(error)
  return data as Profile | null
}
export async function saveProfile(profile: Profile) {
  const { error } = await client().from('profiles').upsert(profile)
  check(error)
}
export async function clearRemoteHistory(userId: string) {
  const { error } = await client().from('watch_history').delete().eq('user_id', userId)
  check(error)
}
export async function saveEpisodeFavorite(userId: string, episodeId: string, add: boolean) {
  const db = client()
  const result = add
    ? await db.from('episode_favorites').upsert({ user_id: userId, episode_id: episodeId })
    : await db.from('episode_favorites').delete().eq('user_id', userId).eq('episode_id', episodeId)
  check(result.error)
}
