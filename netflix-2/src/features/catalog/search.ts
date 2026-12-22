import type { Series } from '@/types/domain'
export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ')
function distance(a: string, b: string) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++)
      current[j] = Math.min(current[j-1]+1, previous[j]+1, previous[j-1]+(a[i-1] === b[j-1] ? 0 : 1))
    previous = current
  }
  return previous[b.length]
}
export function score(query: string, text: string) {
  const q = normalize(query), value = normalize(text)
  if (!q) return 0
  if (value.includes(q)) return 10 + (value.startsWith(q) ? 3 : 0)
  const words = value.split(/\s+/)
  let total = 0
  for (const part of q.split(' ')) {
    const best = Math.min(...words.map(w => w.includes(part) ? 0 : part.length >= 4 ? distance(part, w) : 99))
    if (best > (part.length >= 7 ? 2 : 1)) return 0
    total += 3 - best
  }
  return total
}
export function searchCatalog(series: Series[], query: string) {
  const results: { type: 'series' | 'episode'; series: Series; episodeId?: string; label: string; score: number }[] = []
  if (!normalize(query)) return results
  for (const s of series) {
    const rank = score(query, `${s.title} ${s.category} ${s.description}`)
    if (rank) results.push({ type: 'series', series: s, label: s.title, score: rank + 5 })
    for (const t of s.seasons) for (const e of t.episodes) {
      const rank = Math.max(score(query, [e.customTitle, e.description].filter(Boolean).join(' ')), score(query.replace(/^ep\s*/i, 'episódio '), e.title))
      if (rank) results.push({ type: 'episode', series: s, episodeId: e.id, label: e.customTitle || e.title, score: rank })
    }
  }
  return results.sort((a,b) => b.score-a.score)
}