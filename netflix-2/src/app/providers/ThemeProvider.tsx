import { useEffect } from 'react'
import { useActivity } from '@/app/providers/ActivityProvider'

export function useTheme() {
  const { activity, setPreferences } = useActivity()
  const theme = activity.preferences.theme
  return { theme, toggleTheme: () => setPreferences({ theme: theme === 'dark' ? 'light' : 'dark' }) }
}
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme()
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
  }, [theme])
  return children
}