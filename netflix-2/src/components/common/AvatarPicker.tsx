import { useEffect, useRef, useState } from 'react'
import { validateAvatar } from '@/services/supabase/avatars'

export function AvatarPicker({ existing, file, removed, onChange, onRemove }: {
  existing: string | null; file: File | null; removed: boolean
  onChange: (file: File) => void; onRemove: () => void
}) {
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!file) { setPreview(null); if (input.current) input.current.value = ''; return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  const image = file ? preview : removed ? null : existing
  return <div className="avatar-picker">
    {image && <img className="avatar-preview" src={image} alt="Prévia da foto do perfil" />}
    <label>Foto do perfil
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
        const selected = e.currentTarget.files?.[0]
        if (!selected) return
        const problem = validateAvatar(selected)
        setError(problem || '')
        if (problem) { e.currentTarget.value = ''; return }
        onChange(selected)
      }} />
    </label>
    <small>JPG, PNG ou WebP, até 5 MB.</small>
    {(image || file) && <button type="button" className="button secondary" onClick={() => { setError(''); onRemove() }}>Remover foto</button>}
    {error && <p role="alert">{error}</p>}
  </div>
}
