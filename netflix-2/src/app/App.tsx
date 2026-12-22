import { BrowserRouter } from 'react-router'
import { MotionConfig } from 'motion/react'
import { ThemeProvider } from '@/app/providers/ThemeProvider'
import { AppRoutes } from '@/app/router'

export function App() {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <ThemeProvider><AppRoutes /></ThemeProvider>
      </MotionConfig>
    </BrowserRouter>
  )
}

