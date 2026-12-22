import { supabase } from '@/services/supabase/client'

export const avatarMaxBytes = 5 * 1024 * 1024
const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

export function validateAvatar(file: Pick<File, 'type' | 'size'>): string | null {
  if (!extensions[file.type]) return 'Escolha uma imagem JPG, PNG ou WebP.'
  if (file.size <= 0 || file.size > avatarMaxBytes) return 'A imagem deve ter até 5 MB e não pode estar vazia.'
  return null
}
export function isOwnAvatarPath(path: string, userId: string) {
  return path.startsWith(userId + '/') && path.split('/').length === 2 && !path.includes('..')
}
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const problem = validateAvatar(file)
  if (problem) throw new Error(problem)
  if (!supabase) throw new Error('Supabase não configurado.')
  const path = userId + '/' + crypto.randomUUID() + '.' + extensions[file.type]
  const { error } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw new Error(error.message)
  return path
}
export async function signedAvatar(path: string): Promise<string> {
  if (!supabase) throw new Error('Supabase não configurado.')
  const { data, error } = await supabase.storage.from('avatars').createSignedUrl(path, 3600)
  if (error || !data) throw new Error(error?.message || 'Não foi possível carregar a foto.')
  return data.signedUrl
}
export async function removeAvatar(userId: string, path: string) {
  if (!supabase || !isOwnAvatarPath(path, userId)) return
  const { error } = await supabase.storage.from('avatars').remove([path])
  if (error) throw new Error(error.message)
}
