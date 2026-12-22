export type Theme = 'dark' | 'light'
export interface Episode {
  id: string
  number: number
  title: string
  customTitle: string | null
  description: string
  durationText: string | null
  youtubeId: string | null
}
export interface Season { id: string; number: number; title: string; episodes: Episode[] }
export interface Series {
  id: string; title: string; category: string; description: string
  banner: string; poster: string; posterFallback: string | null
  featured: boolean; seasons: Season[]
}
export interface Profile { id: string; display_name: string | null; avatar_url: string | null; avatar_path?: string | null }
export interface Progress { episodeId: string; seconds: number; duration: number; completed: boolean; updatedAt: string }
export interface HistoryEntry { episodeId: string; lastAccessed: string }
export interface Preferences { theme: Theme; autoplay: boolean }
export interface Activity {
  favorites: string[]; episodeFavorites: string[]; history: HistoryEntry[]; progress: Record<string, Progress>; preferences: Preferences
}
export const episodeId = (seriesId: string, season: number, number: number) =>
  `${seriesId}:${season}:${String(number).padStart(3, '0')}`
export function findEpisode(series: Series[], id: string) {
  for (const item of series) for (const season of item.seasons) {
    const episode = season.episodes.find(e => e.id === id)
    if (episode) return { series: item, season, episode }
  }
  return undefined
}
