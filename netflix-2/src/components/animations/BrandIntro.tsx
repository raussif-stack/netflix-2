import { useEffect, useRef } from 'react'
import gsap from 'gsap'

export function BrandIntro({ onComplete }: { onComplete: () => void }) {
  const element = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onComplete()
      return
    }
    const context = gsap.context(() => {
      gsap.timeline({ onComplete })
        .fromTo('.intro-mark', { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.55 })
        .to('.intro-mark', { opacity: 0, duration: 0.25, delay: 0.15 })
    }, element)
    return () => context.revert()
  }, [onComplete])
  return <div ref={element} className="brand-intro" aria-hidden="true"><span className="intro-mark">NETFLIX 2%</span></div>
}

