import { useEffect, useRef, useState } from 'react'
import { loadYouTube } from '@/services/youtube/iframe'
import type { YouTubePlayer as Player } from '@/services/youtube/iframe'
import type { Progress } from '@/types/domain'

export function YouTubePlayer({ videoId, episodeId, initialSeconds, autoplay = false, onProgress, onEnded }: {
  videoId: string; episodeId: string; initialSeconds: number; autoplay?: boolean
  onProgress: (p: Progress) => void; onEnded: () => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onProgress, onEnded })
  callbacks.current = { onProgress, onEnded }
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const start = useRef(initialSeconds)
  useEffect(() => {
    let disposed = false, state = -1, player: Player | undefined, timer: number | undefined
    const parent = host.current
    if (!parent) return
    const target = document.createElement('div')
    parent.replaceChildren(target)
    setError('')
    function save(completed = false) {
      if (!player) return
      try {
        const seconds = player.getCurrentTime(), duration = player.getDuration()
        if (!Number.isFinite(seconds) || seconds < 2 || !Number.isFinite(duration) || duration <= 0) return
        callbacks.current.onProgress({ episodeId, seconds: completed ? duration : seconds, duration, completed, updatedAt: new Date().toISOString() })
      } catch { /* player ainda não está pronto */ }
    }
    void loadYouTube().then(api => {
      if (disposed) return
      player = new api.Player(target, {
        host: 'https://www.youtube-nocookie.com', videoId, width: '100%', height: '100%',
        playerVars: { origin: window.location.origin, playsinline: 1, start: Math.floor(start.current), autoplay: 0 },
        events: {
          onReady: event => { if (autoplay) event.target.playVideo() },
          onStateChange: event => {
            state = event.data
            window.clearInterval(timer)
            if (event.data === 1) timer = window.setInterval(() => save(), 10000)
            if (event.data === 2) save()
            if (event.data === 0) { save(true); callbacks.current.onEnded() }
          },
          onError: () => { window.clearInterval(timer); setError('O vídeo está indisponível ou não permite incorporação.') },
        },
      })
    }).catch(() => { if (!disposed) setError('Não foi possível carregar o player do YouTube.') })
    const onPageHide = () => { if (state === 1 || state === 2) save() }
    window.addEventListener('pagehide', onPageHide)
    return () => { onPageHide(); disposed = true; window.removeEventListener('pagehide', onPageHide); window.clearInterval(timer); player?.destroy(); parent.replaceChildren() }
  }, [videoId, episodeId, attempt, autoplay])
  return <div className="player-shell">
    <div className="player-host" ref={host} hidden={Boolean(error)} />
    {error && <div className="player-error" role="alert"><p>{error}</p><button className="button secondary" onClick={() => setAttempt(n => n+1)}>Tentar novamente</button>
      <a className="button secondary" href={'https://www.youtube.com/watch?v=' + videoId} target="_blank" rel="noreferrer">Abrir no YouTube ↗</a></div>}
  </div>
}