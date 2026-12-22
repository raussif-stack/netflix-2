import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

// Sem configuração, a aplicação permanece disponível sem simular autenticação.
export const supabase = import.meta.env.MODE !== 'test' && import.meta.env.MODE !== 'e2e' && url && key ? createClient(url, key) : null

