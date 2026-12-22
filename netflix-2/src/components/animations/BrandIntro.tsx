import { createPortal } from 'react-dom'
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
        .fromTo('.intro-letter', { opacity: 0, z: -45, rotateY: -18 }, { opacity: 1, z: 0, rotateY: 0, duration: .38, stagger: .035, ease: 'power2.out' })
        .fromTo('.intro-light', { xPercent: -120, opacity: 0 }, { xPercent: 120, opacity: .65, duration: .55, ease: 'power1.inOut' }, '-=.28')
        .to(element.current, { opacity: 0, duration: .22 }, '+=.08')
    }, element)
    return () => context.revert()
  }, [onComplete])
  return createPortal(<div ref={element} className="brand-intro" aria-hidden="true">
    <span className="intro-mark">{Array.from('NETFLIX 2%').map((letter, i) => <span key={i} className={'intro-letter' + (i > 7 ? ' intro-percent' : '')}>{letter === ' ' ? '\u00a0' : letter}</span>)}<i className="intro-light" /></span>
  </div>, document.body)
}