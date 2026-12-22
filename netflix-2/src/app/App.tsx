import { BrowserRouter } from 'react-router'
import { MotionConfig } from 'motion/react'
import { ThemeProvider } from '@/app/providers/ThemeProvider'
import { AuthProvider } from '@/app/providers/AuthProvider'
import { ActivityProvider } from '@/app/providers/ActivityProvider'
import { CatalogProvider } from '@/app/providers/CatalogProvider'
import { RatingsProvider } from '@/app/providers/RatingsProvider'
import { AppRoutes } from '@/app/router'

export function App() {
  return <BrowserRouter><MotionConfig reducedMotion="user">
    <AuthProvider><ActivityProvider><ThemeProvider><CatalogProvider><RatingsProvider>
      <AppRoutes />
    </RatingsProvider></CatalogProvider></ThemeProvider></ActivityProvider></AuthProvider>
  </MotionConfig></BrowserRouter>
}
