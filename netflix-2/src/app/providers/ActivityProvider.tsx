import { readLegacyActivity } from '@/features/history/legacy'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useAuth } from '@/app/providers/AuthProvider'
import * as remote from '@/services/supabase/activity'
import type { Activity, Preferences, Progress } from '@/types/domain'

const storageKey = 'netflix2-activity-v2'
function defaults(): Activity {
  const theme = typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  return { favorites: [], episodeFavorites: [], history: [], progress: {}, preferences: { theme, autoplay: false } }
}
function readLocal(): Activity {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) return { ...defaults(), ...JSON.parse(raw) as Activity }
    const base = defaults()
    const theme = localStorage.getItem('netflix2-theme')
    if (theme === 'light' || theme === 'dark') base.preferences.theme = theme
    const favorites = JSON.parse(localStorage.getItem('netflix2-favorite-series-v1') || '[]') as string[]
    if (Array.isArray(favorites)) base.favorites = favorites
    return readLegacyActivity(base, localStorage)
  } catch { return defaults() }
}
interface ActivityContextValue {
  activity: Activity; ready: boolean; error: string | null; dismissError: () => void
  toggleFavorite: (id: string) => void
  toggleEpisodeFavorite: (id: string) => void
  setPreferences: (p: Partial<Preferences>) => void
  recordVisit: (id: string) => void
  recordProgress: (p: Progress) => void
  clearHistory: () => void
}
const ActivityContext = createContext<ActivityContextValue | null>(null)
export function ActivityProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const [activity, setActivity] = useState<Activity>(readLocal)
  const current = useRef(activity)
  const [ready, setReady] = useState(false)
  const [owner, setOwner] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const userId = user?.id
  const queue = useRef(Promise.resolve())
  function replace(next: Activity) { current.current = next; setActivity(next) }
  useEffect(() => {
    if (loading) return
    let active = true
    setReady(false); setError(null)
    if (!userId) { replace(readLocal()); setOwner(null); setReady(true); return }
    replace(defaults())
    void remote.loadActivity(userId, defaults().preferences).then(data => {
      if (active) { replace(data); setOwner(userId); setReady(true) }
    }).catch(() => {
      if (active) setError('Não foi possível carregar seus dados. Saia e entre novamente para tentar outra vez.')
    })
    return () => { active = false }
  }, [userId, loading])
  function update(next: Activity, write?: (id: string) => Promise<void>) {
    if (!ready) return
    replace(next)
    if (!userId) {
      try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { setError('Não foi possível salvar neste navegador.') }
    } else if (write) {
      queue.current = queue.current.then(() => write(userId)).catch(() => {
        setError('Uma alteração não foi sincronizada. Recarregue a página para consultar os dados salvos.')
      })
    }
  }
  function toggleFavorite(id: string) {
    const a = current.current, add = !a.favorites.includes(id)
    update({ ...a, favorites: add ? [...a.favorites, id] : a.favorites.filter(x => x !== id) }, uid => remote.saveFavorite(uid, id, add))
  }
  function toggleEpisodeFavorite(id: string) {
    const a = current.current, add = !a.episodeFavorites.includes(id)
    update({ ...a, episodeFavorites: add ? [...a.episodeFavorites, id] : a.episodeFavorites.filter(x => x !== id) },
      uid => remote.saveEpisodeFavorite(uid, id, add))
  }
  function setPreferences(p: Partial<Preferences>) {
    const a = current.current, preferences = { ...a.preferences, ...p }
    update({ ...a, preferences }, uid => remote.savePreferences(uid, preferences))
  }
  function recordVisit(id: string) {
    const a = current.current, lastAccessed = new Date().toISOString()
    update({ ...a, history: [{ episodeId: id, lastAccessed }, ...a.history.filter(h => h.episodeId !== id)].slice(0, 500) },
      uid => remote.saveHistory(uid, id, lastAccessed))
  }
  function recordProgress(p: Progress) {
    const a = current.current
    update({ ...a, progress: { ...a.progress, [p.episodeId]: p } }, uid => remote.saveProgress(uid, p))
  }
  function clearHistory() {
    update({ ...current.current, history: [] }, uid => remote.clearRemoteHistory(uid))
  }
  const visible = ready && !loading && owner === (userId || null)
  return <ActivityContext.Provider value={{ activity: visible ? activity : defaults(), ready: visible, error, dismissError: () => setError(null),
    toggleFavorite, toggleEpisodeFavorite, setPreferences, recordVisit, recordProgress, clearHistory }}>{children}</ActivityContext.Provider>
}
export function useActivity() {
  const value = useContext(ActivityContext)
  if (!value) throw new Error('ActivityProvider ausente')
  return value
}
