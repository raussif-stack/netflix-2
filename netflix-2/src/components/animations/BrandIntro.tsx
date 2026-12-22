import { createPortal } from 'react-dom'
import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { BrandWordmark } from '@/components/common/BrandWordmark'
import { useMotionPreference } from '@/app/providers/MotionPreferenceProvider'

export function BrandIntro({ onComplete }: { onComplete: () => void }) {
  const element = useRef<HTMLDivElement>(null)
  const { reduced } = useMotionPreference()
  useEffect(() => {
    if (reduced) {
      onComplete()
      return
    }
    const context = gsap.context(() => {
      gsap.timeline({ onComplete })
        .fromTo('.intro-orbit', { scale: .78, opacity: 0, rotate: -12 }, { scale: 1, opacity: .8, rotate: 0, duration: .8, ease: 'power3.out' })
        .fromTo('.intro-letter', { opacity: 0, z: -45, rotateY: -18 }, { opacity: 1, z: 0, rotateY: 0, duration: .38, stagger: .035, ease: 'power2.out' })
        .fromTo('.intro-caption', { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .3 }, '-=.15')
        .fromTo('.intro-light', { xPercent: -120, opacity: 0 }, { xPercent: 120, opacity: .65, duration: .55, ease: 'power1.inOut' }, '-=.28')
        .to(element.current, { opacity: 0, duration: .22 }, '+=.08')
    }, element)
    return () => context.revert()
  }, [onComplete, reduced])
  return createPortal(<div ref={element} className="brand-intro" aria-hidden="true">
    <svg className="intro-orbit" viewBox="0 0 400 400" fill="none">
      <circle cx="200" cy="200" r="175" stroke="currentColor" strokeWidth="1" strokeDasharray="2 8" />
      <circle cx="200" cy="200" r="151" stroke="currentColor" strokeWidth=".7" />
      <path d="M200 17v18m0 330v18M17 200h18m330 0h18" stroke="currentColor" />
    </svg>
    <div className="intro-center">
      <span className="intro-mark"><BrandWordmark letterClassName="intro-letter" /><i className="intro-light" /></span>
      <span className="intro-caption">CATÁLOGO DE SÉRIES</span>
    </div>
  </div>, document.body)
}
