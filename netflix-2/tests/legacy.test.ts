import { describe, expect, it } from 'vitest'
import { readLegacyActivity } from '@/features/history/legacy'

describe('preferências antigas', () => {
  it('preserva histórico, progresso e favoritos de episódios', () => {
    localStorage.setItem('netflix2-watch-history', JSON.stringify([{ serieId: 'vida-2', temporada: 1, episodio: 1, acessadoEm: 1000 }]))
    localStorage.setItem('netflix2-episode-progress-v1', JSON.stringify({ 'vida-2:1:1': { currentTime: 15, duration: 100, status: 'in-progress', atualizadoEm: 1000 } }))
    localStorage.setItem('netflix2-episode-favorites-v1', JSON.stringify(['vida-2:1:1']))
    localStorage.setItem('netflix2-auto-next-v1', 'true')
    const result = readLegacyActivity({ favorites: [], episodeFavorites: [], history: [], progress: {}, preferences: { theme: 'dark', autoplay: false } }, localStorage)
    expect(result.history[0].episodeId).toBe('vida-2:1:001')
    expect(result.progress['vida-2:1:001'].seconds).toBe(15)
    expect(result.episodeFavorites).toEqual(['vida-2:1:001'])
    expect(result.preferences.autoplay).toBe(true)
  })
})