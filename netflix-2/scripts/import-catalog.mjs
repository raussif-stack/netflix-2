import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.join(root, 'scripts/source/catalogo.original.js')
const sourceCode = fs.readFileSync(source, 'utf8')
const context = {}
vm.runInNewContext(sourceCode + '\n;globalThis.result = catalogo', context, { timeout: 3000 })
const catalog = JSON.parse(JSON.stringify(context.result))
assert.equal(catalog.length, 4)
let count = 0
const ids = new Set()
for (const series of catalog) {
  for (const season of series.temporadas) {
    for (const episode of season.episodios) {
      count++
      if (episode.youtubeId) {
        assert.match(episode.youtubeId, /^[A-Za-z0-9_-]{11}$/)
        assert(!ids.has(episode.youtubeId), 'ID de vídeo duplicado')
        ids.add(episode.youtubeId)
      }
    }
  }
}
assert.equal(count, 258)
assert.equal(ids.size, 257)
const write = (relative, content) => {
  const target = path.join(root, relative)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, content)
}
const notes = [...sourceCode.matchAll(/"extra"\s*:\s*("(?:\\.|[^"\\])*")/g)].map(match => ({ key: 'extra', value: JSON.parse(match[1]) }))
write('scripts/source-notes.json', JSON.stringify(notes, null, 2) + '\n')
write('src/data/catalog.json', JSON.stringify(catalog, null, 2) + '\n')
const quote = value => value == null || value === '' ? 'null' : "'" + String(value).replaceAll("'", "''") + "'"
const statements = ['-- Gerado por scripts/import-catalog.mjs. Reexecutável.','begin;']
for (const s of catalog) {
  statements.push(`insert into public.series (id, title, category, description, banner, poster, poster_fallback, featured) values (${[s.id,s.titulo,s.categoria,s.descricao,s.banner,s.capa,s.capaFallback].map(quote).join(', ')}, ${s.destaque}) on conflict (id) do update set title = excluded.title, category = excluded.category, description = excluded.description, banner = excluded.banner, poster = excluded.poster, poster_fallback = excluded.poster_fallback, featured = excluded.featured;`)
  for (const t of s.temporadas) {
    const seasonId = `${s.id}:${t.numero}`
    statements.push(`insert into public.seasons (id, series_id, number, title) values (${quote(seasonId)}, ${quote(s.id)}, ${t.numero}, ${quote(t.titulo)}) on conflict (id) do update set title = excluded.title;`)
    for (const e of t.episodios) {
      const id = `${seasonId}:${String(e.numero).padStart(3,'0')}`
      statements.push(`insert into public.episodes (id, season_id, number, title, custom_title, duration_text, youtube_id) values (${quote(id)}, ${quote(seasonId)}, ${e.numero}, ${quote(e.titulo)}, ${quote(e.descricao)}, ${quote(e.duracao === 'A definir' ? null : e.duracao)}, ${quote(e.youtubeId)}) on conflict (id) do update set title = excluded.title, custom_title = coalesce(excluded.custom_title, episodes.custom_title), duration_text = coalesce(excluded.duration_text, episodes.duration_text), youtube_id = coalesce(excluded.youtube_id, episodes.youtube_id);`)
    }
  }
}
statements.push('commit;')
write('supabase/seed/catalog.sql', statements.join('\n') + '\n')
for (const series of catalog) {
  for (const asset of [series.banner, series.capa, series.capaFallback]) {
    if (asset) assert(fs.existsSync(path.join(root, 'public', asset)), 'Recurso visual ausente: ' + asset)
  }
}
console.log(`Catálogo exportado: ${catalog.length} séries, ${count} episódios, ${ids.size} IDs.`)