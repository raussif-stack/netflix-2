import { useEffect, useRef, useState } from 'react'

const listeners = new Map<Element, (visible: boolean) => void>()
let sharedObserver: IntersectionObserver | undefined
function observe(element: Element, listener: (visible: boolean) => void) {
  if (!sharedObserver) sharedObserver = new IntersectionObserver(entries => {
    for (const entry of entries) listeners.get(entry.target)?.(entry.isIntersecting)
  }, { threshold: .08 })
  listeners.set(element, listener)
  sharedObserver.observe(element)
  return () => {
    sharedObserver?.unobserve(element)
    listeners.delete(element)
    if (!listeners.size) { sharedObserver?.disconnect(); sharedObserver = undefined }
  }
}

export function useNeonBorder<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [visible, setVisible] = useState(false)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    if (!('IntersectionObserver' in window)) { setVisible(true); setSeen(true); return }
    return observe(element, inView => { setVisible(inView); if (inView) setSeen(true) })
  }, [])
  return { ref, visible, seen }
}
