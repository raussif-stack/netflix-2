import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useMotionPreference } from '@/app/providers/MotionPreferenceProvider'
import { StudioIcon } from '@/components/common/StudioIcon'

export function Carousel({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  const viewport = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const { reduced } = useMotionPreference()
  const [edges, setEdges] = useState({ before: false, after: false })
  const update = useCallback(() => {
    const el = viewport.current
    if (!el) return
    const before = el.scrollLeft > 2
    const after = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
    setEdges(old => old.before === before && old.after === after ? old : { before, after })
  }, [])
  useEffect(() => {
    const el = viewport.current
    if (!el) return
    update()
    el.addEventListener('scroll', update, { passive: true })
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
    observer?.observe(el)
    if (track.current) observer?.observe(track.current)
    window.addEventListener('resize', update)
    return () => { el.removeEventListener('scroll', update); window.removeEventListener('resize', update); observer?.disconnect() }
  }, [update, children])
  function move(direction: number) {
    const el = viewport.current
    if (el) el.scrollBy({ left: direction * Math.max(200, el.clientWidth * .8), behavior: reduced ? 'instant' : 'smooth' })
  }
  return <div className={'carousel ' + className} role="region" aria-label={label} aria-roledescription="carrossel">
    {(edges.before || edges.after) && <div className="carousel-controls">
      <button type="button" aria-label={'Anterior · ' + label} disabled={!edges.before} onClick={() => move(-1)}><StudioIcon name="arrow-left" /></button>
      <button type="button" aria-label={'Próximo · ' + label} disabled={!edges.after} onClick={() => move(1)}><StudioIcon name="arrow-right" /></button>
    </div>}
    <div className="carousel-viewport" ref={viewport} tabIndex={0} aria-label={'Itens de ' + label}>
      <div ref={track} className="carousel-track">
        {children}
      </div>
    </div>
  </div>
}
