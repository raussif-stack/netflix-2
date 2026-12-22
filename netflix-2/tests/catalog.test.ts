import { describe, expect, it } from 'vitest'
import { localCatalog } from '@/services/catalog/repository'
import { searchCatalog, normalize } from '@/features/catalog/search'

describe('catálogo original', () => {
  it('preserva contagem, IDs e episódio sem vídeo', async () => {
    const catalog = await localCatalog()
    const episodes = catalog.flatMap(s => s.seasons.flatMap(t => t.episodes))
    expect(catalog.map(s => s.seasons[0].episodes.length)).toEqual([245,6,3,4])
    expect(episodes).toHaveLength(258)
    const videos = episodes.flatMap(e => e.youtubeId ? [e.youtubeId] : [])
    expect(new Set(videos).size).toBe(257)
    expect(videos.every(id => /^[A-Za-z0-9_-]{11}$/.test(id))).toBe(true)
    expect(catalog[0].seasons[0].episodes[244].youtubeId).toBeNull()
    expect(episodes[0].youtubeId).toBe('0LfDv8SSDIo')
  })
  it('normaliza acentos, busca parcial, número e erros pequenos', async () => {
    const catalog = await localCatalog()
    expect(normalize('  AÇÃO  ')).toBe('acao')
    expect(searchCatalog(catalog, 'VIDA 2%')[0].series.id).toBe('vida-2')
    expect(searchCatalog(catalog, 'EP 010').some(r => r.episodeId === 'vida-2:1:010')).toBe(true)
    expect(searchCatalog(catalog, 'retençao').length).toBeGreaterThan(0)
    expect(searchCatalog(catalog, 'zzzzzzzzzzzz')).toHaveLength(0)
  })
})