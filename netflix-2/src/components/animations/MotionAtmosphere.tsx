import { useEffect, useRef } from 'react'

const revealSelector = '.section-heading, .episode-row, .collection-card, .series-description'
const spotlightSelector = '.neon-border, .episode-row, .collection-card'

export function MotionAtmosphere() {
  const field = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let stop = () => {}
    function start() {
      stop()
      if (media.matches) return
      let frame = 0, scrollFrame = 0
      let current: HTMLElement | null = null
      let pointer: { x: number; y: number; target: HTMLElement | null } | null = null
      const observer: IntersectionObserver | null = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          ;(entry.target as HTMLElement).dataset.motionSeen = 'true'
          observer?.unobserve(entry.target)
        }
      }, { threshold: .08 }) : null
      const observed = new Set<HTMLElement>()
      function watch(root: ParentNode) {
        const elements = [...root.querySelectorAll<HTMLElement>(revealSelector)]
        if (root instanceof HTMLElement && root.matches(revealSelector)) elements.push(root)
        for (const element of elements) {
          if (!observer || observed.has(element)) continue
          observed.add(element)
          element.dataset.motionReveal = 'true'
          observer.observe(element)
        }
      }
      watch(document)
      const mutations = new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes) if (node instanceof HTMLElement) watch(node)
        for (const record of records) for (const node of record.removedNodes) if (node instanceof HTMLElement) {
          for (const element of [node, ...node.querySelectorAll<HTMLElement>(revealSelector)]) {
            if (!element.isConnected && observed.delete(element)) observer?.unobserve(element)
          }
        }
      })
      mutations.observe(document.body, { childList: true, subtree: true })
      function clearSpot() {
        if (current) {
          delete current.dataset.motionSpot
          for (const name of ['--spot-x', '--spot-y', '--tilt-x', '--tilt-y']) current.style.removeProperty(name)
        }
        current = null
      }
      function paint() {
        frame = 0
        if (!pointer) return
        const { x, y, target } = pointer
        field.current?.style.setProperty('--ambient-x', ((x / Math.max(1, innerWidth)) - .5) * 22 + 'px')
        field.current?.style.setProperty('--ambient-y', ((y / Math.max(1, innerHeight)) - .5) * 16 + 'px')
        if (current !== target) { clearSpot(); current = target }
        if (!current) return
        const rect = current.getBoundingClientRect()
        const px = Math.max(0, Math.min(1, (x - rect.left) / Math.max(1, rect.width)))
        const py = Math.max(0, Math.min(1, (y - rect.top) / Math.max(1, rect.height)))
        current.dataset.motionSpot = 'true'
        current.style.setProperty('--spot-x', px * 100 + '%')
        current.style.setProperty('--spot-y', py * 100 + '%')
        current.style.setProperty('--tilt-x', (py - .5) * -4 + 'deg')
        current.style.setProperty('--tilt-y', (px - .5) * 5 + 'deg')
      }
      function move(event: PointerEvent) {
        if (event.pointerType === 'touch') return
        const target = event.target instanceof Element ? event.target.closest<HTMLElement>(spotlightSelector) : null
        pointer = { x: event.clientX, y: event.clientY, target }
        if (!frame) frame = requestAnimationFrame(paint)
      }
      function leave(event: PointerEvent) { if (!event.relatedTarget) { pointer = null; clearSpot() } }
      function scroll() {
        if (scrollFrame) return
        scrollFrame = requestAnimationFrame(() => {
          field.current?.style.setProperty('--ambient-scroll', Math.min(window.scrollY, 600) * .035 + 'px')
          scrollFrame = 0
        })
      }
      const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
      if (fine) { document.addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerout', leave) }
      window.addEventListener('scroll', scroll, { passive: true })
      stop = () => {
        mutations.disconnect(); observer?.disconnect(); clearSpot()
        cancelAnimationFrame(frame); cancelAnimationFrame(scrollFrame)
        document.removeEventListener('pointermove', move); document.removeEventListener('pointerout', leave)
        window.removeEventListener('scroll', scroll)
        for (const element of observed) { delete element.dataset.motionReveal; delete element.dataset.motionSeen }
      }
    }
    start()
    media.addEventListener('change', start)
    return () => { stop(); media.removeEventListener('change', start) }
  }, [])
  return <div ref={field} className="ambient-field" aria-hidden="true"><div className="ambient-grid" /><div className="ambient-dust" /></div>
}
