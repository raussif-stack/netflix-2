import { useEffect, useState } from 'react'
import { validateCatalogImage } from '@/services/supabase/catalogImages'
import { assetUrl } from '@/services/catalog/repository'

export function CatalogImagePicker({ label, existing, file, removed, optional, onChange, onRemove }: {
  label: string; existing: string | null; file: File | null; removed: boolean; optional?: boolean
  onChange: (file: File) => void; onRemove: () => void
}) {
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!file) { setPreview(null); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  const image = file ? preview : !removed && existing ? assetUrl(existing) : null
  return <div className="catalog-image-picker">
    <label>{label}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
      const selected = e.currentTarget.files?.[0]
      if (!selected) return
      const problem = validateCatalogImage(selected)
      setError(problem || '')
      if (problem) { e.currentTarget.value = ''; return }
      onChange(selected)
      e.currentTarget.value = ''
    }} /></label>
    {image && <img src={image} alt={'Prévia de ' + label.toLowerCase()} />}
    <small>JPG, PNG ou WebP, até 5 MB. A imagem é enviada ao salvar.</small>
    {(file || (optional && image)) && <button type="button" className="button secondary" onClick={() => {
      setError(''); onRemove()
    }}>{file ? 'Cancelar nova imagem' : 'Remover capa alternativa'}</button>}
    {error && <p role="alert">{error}</p>}
  </div>
}
