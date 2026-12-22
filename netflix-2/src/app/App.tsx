import { BrowserRouter } from 'react-router'
import { MotionPreferenceProvider } from '@/app/providers/MotionPreferenceProvider'
import { ThemeProvider } from '@/app/providers/ThemeProvider'
import { AuthProvider } from '@/app/providers/AuthProvider'
import { ActivityProvider } from '@/app/providers/ActivityProvider'
import { CatalogProvider } from '@/app/providers/CatalogProvider'
import { RatingsProvider } from '@/app/providers/RatingsProvider'
import { AppRoutes } from '@/app/router'

export function App() {
  return <BrowserRouter><MotionPreferenceProvider>
    <AuthProvider><ActivityProvider><ThemeProvider><CatalogProvider><RatingsProvider>
      <AppRoutes />
    </RatingsProvider></CatalogProvider></ThemeProvider></ActivityProvider></AuthProvider>
  </MotionPreferenceProvider></BrowserRouter>
}
