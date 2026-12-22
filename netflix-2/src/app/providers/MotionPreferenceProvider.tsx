import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'

type MotionPreference = 'system' | 'full' | 'reduced'
interface MotionPreferenceValue {
  preference: MotionPreference
  setPreference: (value: MotionPreference) => void
  reduced: boolean
  systemReduced: boolean
}
const key = 'netflix2-motion-preference'
const Context = createContext<MotionPreferenceValue | null>(null)
function readPreference(): MotionPreference {
  try {
    const saved = localStorage.getItem(key)
    if (saved === 'full' || saved === 'reduced') return saved
  } catch { /* armazenamento indisponível */ }
  return 'full'
}
function systemPreference() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
export function MotionPreferenceProvider({ children }: { children: ReactNode }) {
  const [preference, update] = useState<MotionPreference>(readPreference)
  const [systemReduced, setSystemReduced] = useState(systemPreference)
  const reduced = preference === 'reduced' || (preference === 'system' && systemReduced)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setSystemReduced(query.matches)
    change()
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  useLayoutEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full'
    return () => { delete document.documentElement.dataset.motion }
  }, [reduced])
  function setPreference(value: MotionPreference) {
    update(value)
    try { localStorage.setItem(key, value) } catch { /* preferência válida nesta sessão */ }
  }
  return <Context.Provider value={{ preference, setPreference, reduced, systemReduced }}>
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>{children}</MotionConfig>
  </Context.Provider>
}
export function useMotionPreference() {
  const value = useContext(Context)
  if (!value) throw new Error('MotionPreferenceProvider ausente')
  return value
}
