import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { ReactNode } from 'react'
import { getCatalog } from '@/services/catalog/repository'
import type { Series } from '@/types/domain'

const CatalogContext = createContext<{ series: Series[]; loading: boolean; error: string | null; reload: () => void } | null>(null)
export function CatalogProvider({ children }: { children: ReactNode }) {
  const [series, setSeries] = useState<Series[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => setRevision(v => v + 1), [])
  useEffect(() => {
    let active = true
    setLoading(true); setError(null)
    getCatalog().then(data => { if (active) setSeries(data) })
      .catch(() => { if (active) setError('Não foi possível carregar o catálogo.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [revision])
  return <CatalogContext.Provider value={{ series, loading, error, reload }}>{children}</CatalogContext.Provider>
}
export function useCatalog() {
  const value = useContext(CatalogContext)
  if (!value) throw new Error('CatalogProvider ausente')
  return value
}