import { describe, expect, it } from 'vitest'
import { avatarMaxBytes, isOwnAvatarPath, validateAvatar } from '@/services/supabase/avatars'

describe('validação de fotos', () => {
  it('aceita apenas formatos e tamanhos permitidos', () => {
    expect(validateAvatar({ type: 'image/png', size: avatarMaxBytes })).toBeNull()
    expect(validateAvatar({ type: 'image/jpeg', size: 100 })).toBeNull()
    expect(validateAvatar({ type: 'image/webp', size: 100 })).toBeNull()
    expect(validateAvatar({ type: 'image/svg+xml', size: 100 })).toBeTruthy()
    expect(validateAvatar({ type: 'image/png', size: avatarMaxBytes + 1 })).toBeTruthy()
    expect(validateAvatar({ type: 'image/png', size: 0 })).toBeTruthy()
  })
  it('restringe a remoção à pasta do usuário', () => {
    expect(isOwnAvatarPath('user-a/photo.png', 'user-a')).toBe(true)
    expect(isOwnAvatarPath('user-b/photo.png', 'user-a')).toBe(false)
    expect(isOwnAvatarPath('user-a/../photo.png', 'user-a')).toBe(false)
  })
})
