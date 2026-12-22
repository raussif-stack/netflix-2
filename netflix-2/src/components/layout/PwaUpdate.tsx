import { useEffect, useState } from 'react'

export function PwaUpdate() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null)
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let active = true, requested = false
    const onController = () => { if (requested) window.location.reload() }
    navigator.serviceWorker.addEventListener('controllerchange', onController)
    void navigator.serviceWorker.register('/service-worker.js', { updateViaCache: 'none' }).then(reg => {
      if (!active) return
      if (reg.waiting) setWaiting(reg.waiting)
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing
        worker?.addEventListener('statechange', () => {
          if (active && worker.state === 'installed' && navigator.serviceWorker.controller) setWaiting(reg.waiting)
        })
      })
    }).catch(() => { /* instalação opcional */ })
    const markRequested = () => { requested = true }
    window.addEventListener('netflix2-update-requested', markRequested)
    return () => {
      active = false
      navigator.serviceWorker.removeEventListener('controllerchange', onController)
      window.removeEventListener('netflix2-update-requested', markRequested)
    }
  }, [])
  if (!waiting) return null
  return <div className="notice" role="status">Uma atualização está disponível. <button onClick={() => {
    window.dispatchEvent(new Event('netflix2-update-requested'))
    waiting.postMessage({ type: 'ACTIVATE_UPDATE' })
    setWaiting(null)
  }}>Atualizar agora</button> <button onClick={() => setWaiting(null)}>Depois</button></div>
}