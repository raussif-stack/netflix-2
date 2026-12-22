import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/app/providers/AuthProvider'
import { useCatalog } from '@/app/providers/CatalogProvider'
import { saveRecord, deleteRecord } from '@/services/supabase/admin'
import { episodeId } from '@/types/domain'
import { CatalogImagePicker } from '@/components/common/CatalogImagePicker'
import { uploadCatalogImage } from '@/services/supabase/catalogImages'

type ImageField = 'banner' | 'poster' | 'fallback'
const emptyImages = (): Record<ImageField, File | null> => ({ banner: null, poster: null, fallback: null })

export default function Admin() {
  const { user, loading, admin } = useAuth()
  const { series, reload } = useCatalog()
  const [seriesId, setSeriesId] = useState('')
  const [seasonId, setSeasonId] = useState('')
  const [episode, setEpisode] = useState('')
  const [mode, setMode] = useState<'series' | 'seasons' | 'episodes'>('series')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [images, setImages] = useState(emptyImages)
  const [removeFallback, setRemoveFallback] = useState(false)
  const s = series.find(x => x.id === seriesId)
  const t = s?.seasons.find(x => x.id === seasonId)
  const ep = t?.episodes.find(x => x.id === episode)
  if (loading) return <p className="notice">Verificando acesso…</p>
  if (!user || !admin) return <section className="form-page"><h1>Acesso restrito</h1><Link to="/login">Entrar</Link></section>
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const text = (key: string) => String(data.get(key) || '').trim()
    const table: 'series' | 'seasons' | 'episodes' = mode
    let record: Record<string, unknown>
    if (mode === 'series') {
      const id = s?.id || text('id')
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) { setMessage('Use um identificador com letras minúsculas, números e hífens.'); return }
      if (!s && series.some(x => x.id === id)) { setMessage('Identificador já cadastrado.'); return }
      if ((!images.banner && !s?.banner) || (!images.poster && !s?.poster)) {
        setMessage('Selecione uma imagem para o banner e outra para a capa.'); return
      }
      setBusy(true); setMessage('')
      try {
        const banner = images.banner ? await uploadCatalogImage(images.banner) : s?.banner
        const poster = images.poster ? await uploadCatalogImage(images.poster) : s?.poster
        const fallback = images.fallback ? await uploadCatalogImage(images.fallback) : removeFallback ? null : s?.posterFallback || null
        record = { id, title: text('title'), category: text('category'), description: text('description'), banner, poster, poster_fallback: fallback, featured: data.has('featured') }
      } catch (err) {
        setMessage(err instanceof Error ? err.message : 'Falha ao enviar imagens.'); setBusy(false); return
      }
    } else if (mode === 'seasons' && s) {
      const number = t?.number || Number(text('number'))
      record = { id: t?.id || s.id + ':' + number, series_id: s.id, number, title: text('title') }
    } else if (mode === 'episodes' && s && t) {
      const number = ep?.number || Number(text('number'))
      const video = text('youtube')
      if (video && !/^[A-Za-z0-9_-]{11}$/.test(video)) { setMessage('O ID do YouTube deve ter 11 caracteres.'); return }
      record = { id: ep?.id || episodeId(s.id, t.number, number), season_id: t.id, number, title: ep?.title || 'Episódio ' + String(number).padStart(3,'0'), custom_title: text('title') || null, description: text('description'), duration_text: text('duration') || null, youtube_id: video || null }
    } else { setMessage('Selecione a série e a temporada necessárias.'); return }
    setBusy(true); setMessage('')
    try { await saveRecord(table, record); setImages(emptyImages()); setRemoveFallback(false); setMessage('Alterações salvas.'); reload() }
    catch (err) { setMessage(err instanceof Error ? err.message : 'Falha ao salvar.') }
    finally { setBusy(false) }
  }
  async function remove() {
    const target = mode === 'series' ? s : mode === 'seasons' ? t : ep
    if (!target) return
    const label = mode === 'series' ? 'a série e seus episódios' : mode === 'seasons' ? 'a temporada e seus episódios' : 'o episódio'
    if (!window.confirm('Excluir ' + label + ' e os registros associados? Esta ação é permanente.')) return
    setBusy(true)
    try {
      await deleteRecord(mode, target.id)
      if (mode === 'series') setSeriesId('')
      if (mode !== 'episodes') setSeasonId('')
      setEpisode(''); setMessage('Registro excluído.'); reload()
    }
    catch (err) { setMessage(err instanceof Error ? err.message : 'Falha ao excluir.') }
    finally { setBusy(false) }
  }

  return <section className="form-page admin-page"><p className="eyebrow">GESTÃO</p><h1>Catálogo</h1>
    <div className="filters">{(['series','seasons','episodes'] as const).map(m => <button key={m} aria-pressed={mode === m} onClick={() => { setMode(m); setMessage('') }}>{m === 'series' ? 'Séries' : m === 'seasons' ? 'Temporadas' : 'Episódios'}</button>)}</div>
    <label>Série<select value={seriesId} onChange={e => { setSeriesId(e.target.value); setSeasonId(''); setEpisode(''); setImages(emptyImages()); setRemoveFallback(false) }}>
      <option value="">Nova série</option>{series.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
    {mode !== 'series' && s && <label>Temporada<select value={seasonId} onChange={e => { setSeasonId(e.target.value); setEpisode('') }}>
      <option value="">Nova temporada</option>{s.seasons.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
    {mode === 'episodes' && t && <label>Episódio<select value={episode} onChange={e => setEpisode(e.target.value)}>
      <option value="">Novo episódio</option>{t.episodes.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
    <form key={[mode,seriesId,seasonId,episode].join('|')} onSubmit={submit}>
      {mode === 'series' && <>
        {!s && <label>Identificador<input name="id" required /></label>}
        <label>Título<input name="title" defaultValue={s?.title} required /></label>
        <label>Categoria<input name="category" defaultValue={s?.category} required /></label>
        <label>Descrição<textarea name="description" defaultValue={s?.description} /></label>
        {(['banner', 'poster', 'fallback'] as const).map(field => <CatalogImagePicker key={field}
          label={field === 'banner' ? 'Banner' : field === 'poster' ? 'Capa' : 'Capa alternativa'}
          existing={field === 'banner' ? s?.banner || null : field === 'poster' ? s?.poster || null : s?.posterFallback || null}
          file={images[field]} removed={field === 'fallback' && removeFallback} optional={field === 'fallback'}
          onChange={file => { setImages(current => ({ ...current, [field]: file })); if (field === 'fallback') setRemoveFallback(false) }}
          onRemove={() => {
            if (images[field]) setImages(current => ({ ...current, [field]: null }))
            else if (field === 'fallback') setRemoveFallback(true)
          }} />)}
        <label className="checkbox"><input type="checkbox" name="featured" defaultChecked={s?.featured} /> Em destaque</label>
      </>}
      {mode === 'seasons' && s && <>
        <label>Número<input type="number" min="1" name="number" defaultValue={t?.number || ''} disabled={Boolean(t)} required /></label>
        <label>Título<input name="title" defaultValue={t?.title} required /></label>
      </>}
      {mode === 'episodes' && t && <>
        <label>Número<input type="number" min="1" name="number" defaultValue={ep?.number || ''} disabled={Boolean(ep)} required /></label>
        <label>Título personalizado<input name="title" defaultValue={ep?.customTitle || ''} /></label>
        <label>Descrição<textarea name="description" defaultValue={ep?.description} /></label>
        <label>Duração<input name="duration" defaultValue={ep?.durationText || ''} /></label>
        <label>ID do YouTube<input name="youtube" defaultValue={ep?.youtubeId || ''} /></label>
      </>}
      {(mode === 'series' || (mode === 'seasons' && s) || (mode === 'episodes' && t)) && <button className="button primary" disabled={busy}>Salvar</button>}
    </form>
    {((mode === 'series' && s) || (mode === 'seasons' && t) || (mode === 'episodes' && ep)) &&
      <button className="button danger" disabled={busy} onClick={() => void remove()}>
        Excluir {mode === 'series' ? 'série' : mode === 'seasons' ? 'temporada' : 'episódio'}
      </button>}
    {message && <p role="status" className="notice">{message}</p>}
  </section>
}
