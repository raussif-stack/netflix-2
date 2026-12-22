import { useEffect, useState } from 'react'
import { useMotionPreference } from '@/app/providers/MotionPreferenceProvider'

export function BackToTop() {
  const { reduced } = useMotionPreference()
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      setVisible(window.scrollY > 320)
    }
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])
  if (!visible) return null
  function returnToTop() {
    document.querySelector<HTMLElement>('.header-brand')?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
  }
  return <button type="button" className="back-to-top" aria-label="Voltar ao topo" title="Voltar ao topo" onClick={returnToTop}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 14 6-6 6 6" />
    </svg>
  </button>
}
