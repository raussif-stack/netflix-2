import { supabase } from '@/services/supabase/client'
import { validateAvatar } from '@/services/supabase/avatars'

export const validateCatalogImage = validateAvatar
const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

export async function uploadCatalogImage(file: File): Promise<string> {
  const problem = validateCatalogImage(file)
  if (problem) throw new Error(problem)
  if (!supabase) throw new Error('Supabase não configurado.')
  const path = crypto.randomUUID() + '.' + extensions[file.type]
  const bucket = supabase.storage.from('catalog-images')
  const { error } = await bucket.upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw new Error(error.message)
  return bucket.getPublicUrl(path).data.publicUrl
}
