import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/services/supabase/client'

const AuthContext = createContext<{ user: User | null; loading: boolean; admin: boolean } | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [admin, setAdmin] = useState(false)
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next); setLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  const user = session?.user || null
  useEffect(() => {
    let active = true
    setAdmin(false)
    if (supabase && user) {
      void supabase.rpc('is_admin').then(({ data, error }) => {
        if (active) setAdmin(!error && data === true)
      })
    }
    return () => { active = false }
  }, [user?.id])
  return <AuthContext.Provider value={{ user, loading, admin }}>{children}</AuthContext.Provider>
}
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider ausente')
  return value
}