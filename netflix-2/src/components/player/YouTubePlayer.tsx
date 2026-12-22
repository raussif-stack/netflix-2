import { useEffect, useRef, useState } from 'react'
import { loadYouTube } from '@/services/youtube/iframe'
import type { YouTubePlayer as Player } from '@/services/youtube/iframe'
import type { Progress } from '@/types/domain'
import { CinematicIntro, INTRO_DURATION } from './CinematicIntro'

function timeLabel(seconds: number) {
  const value = Math.max(0, Math.floor(seconds || 0))
  const hours = Math.floor(value / 3600)
  const minutes = Math.floor(value / 60) % 60
  return (hours ? hours + ':' + String(minutes).padStart(2, '0') : String(minutes)) + ':' + String(value % 60).padStart(2, '0')
}

export function YouTubePlayer({ videoId, episodeId, initialSeconds, autoplay = false, hasNext = false, autoNext = false, onProgress, onEnded }: {
  videoId: string; episodeId: string; initialSeconds: number; autoplay?: boolean
  hasNext?: boolean; autoNext?: boolean
  onProgress: (p: Progress) => void; onEnded: () => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const shell = useRef<HTMLDivElement>(null)
  const playerRef = useRef<Player | null>(null)
  const callbacks = useRef({ onProgress, onEnded })
  callbacks.current = { onProgress, onEnded }
  const start = useRef(initialSeconds)
  const resume = useRef(autoplay)
  const playbackState = useRef(-1)
  const introDone = useRef(false)
  const introRunning = useRef(false)
  const restartAfterIntro = useRef(false)
  const playAfterIntro = useRef(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [native, setNative] = useState(false)
  const [ready, setReady] = useState(false)
  const [buffering, setBuffering] = useState(false)
  const [ended, setEnded] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [cancelled, setCancelled] = useState(false)
  const [introActive, setIntroActive] = useState(false)
  const [state, setState] = useState(-1)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(100)
  const [muted, setMuted] = useState(false)
  const [rates, setRates] = useState<number[]>([1])
  const [rate, setRate] = useState(1)
  const [settings, setSettings] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const presentation = fullscreen || expanded
  const nativeControls = native || presentation
  const seeking = useRef(false)

  useEffect(() => {
    start.current = initialSeconds
    resume.current = autoplay
    playbackState.current = -1
    introDone.current = false; introRunning.current = false; restartAfterIntro.current = false; playAfterIntro.current = false
    setIntroActive(false)
    setEnded(false); setCountdown(null); setCancelled(false)
    // O progresso pode mudar durante a reprodução. Só reiniciamos ao trocar de episódio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodeId, videoId])

  function beginIntro() {
    if (introRunning.current) return
    introRunning.current = true
    setIntroActive(true)
  }
  function finishIntro() {
    if (!introRunning.current) return
    introRunning.current = false; introDone.current = true
    playAfterIntro.current = true
    setIntroActive(false)
  }
  useEffect(() => {
    if (introActive || !playAfterIntro.current) return
    playAfterIntro.current = false
    if (restartAfterIntro.current) {
      playerRef.current?.seekTo(0, true)
      restartAfterIntro.current = false
    }
    playerRef.current?.playVideo()
  }, [introActive])
  useEffect(() => {
    if (!introActive) return
    const timer = window.setTimeout(finishIntro, INTRO_DURATION)
    return () => window.clearTimeout(timer)
    // A abertura termina uma única vez por reprodução.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introActive])

  useEffect(() => {
    if (!ended || !hasNext || !autoNext || cancelled) { setCountdown(null); return }
    const deadline = Date.now() + 10000
    setCountdown(10)
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setCountdown(remaining)
      if (!remaining) { window.clearInterval(timer); callbacks.current.onEnded() }
    }, 200)
    return () => window.clearInterval(timer)
  }, [ended, hasNext, autoNext, cancelled])

  useEffect(() => {
    let disposed = false, currentState = -1, player: Player | undefined, timer: number | undefined, poll: number | undefined
    const parent = host.current
    if (!parent) return
    const target = document.createElement('div')
    parent.replaceChildren(target)
    setError(''); setReady(false); setBuffering(false); setState(-1); setSettings(false)
    function save(completed = false) {
      if (!player) return
      try {
        const seconds = player.getCurrentTime(), length = player.getDuration()
        if (!Number.isFinite(seconds) || seconds < 2 || !Number.isFinite(length) || length <= 0) return
        callbacks.current.onProgress({ episodeId, seconds: completed ? length : seconds, duration: length, completed, updatedAt: new Date().toISOString() })
      } catch { /* player ainda não está pronto */ }
    }
    function refresh() {
      if (!player || disposed) return
      try {
        const length = player.getDuration(), position = player.getCurrentTime()
        if (Number.isFinite(length)) setDuration(length)
        if (!seeking.current && Number.isFinite(position)) setTime(position)
        setMuted(player.isMuted()); setVolume(player.getVolume())
      } catch { /* player ainda não está pronto */ }
    }
    void loadYouTube().then(api => {
      if (disposed) return
      player = new api.Player(target, {
        host: 'https://www.youtube-nocookie.com', videoId, width: '100%', height: '100%',
        playerVars: { origin: window.location.origin, playsinline: 1, start: Math.floor(start.current), autoplay: 0, controls: nativeControls ? 1 : 0 },
        events: {
          onReady: event => {
            if (disposed) return
            playerRef.current = event.target
            setReady(true)
            setRates(event.target.getAvailablePlaybackRates())
            setRate(event.target.getPlaybackRate())
            refresh()
            poll = window.setInterval(refresh, 500)
            if (resume.current) {
              if (introDone.current) event.target.playVideo()
              else beginIntro()
            }
          },
          onStateChange: event => {
            if (disposed) return
            currentState = event.data; playbackState.current = event.data; setState(event.data)
            setBuffering(event.data === 3)
            if (event.data === 1) {
              setEnded(false)
              if (!introDone.current) { event.target.pauseVideo(); beginIntro(); return }
            }
            window.clearInterval(timer)
            if (event.data === 1) timer = window.setInterval(() => save(), 10000)
            if (event.data === 2) save()
            if (event.data === 0) { save(true); setCancelled(false); setEnded(true) }
          },
          onError: () => { if (!disposed) {
            window.clearInterval(timer); introRunning.current = false; setIntroActive(false)
            setError('O vídeo está indisponível ou não permite incorporação.')
          } },
        },
      })
    }).catch(() => { if (!disposed) setError('Não foi possível carregar o player do YouTube.') })
    const onPageHide = () => { if (currentState === 1 || currentState === 2) save() }
    window.addEventListener('pagehide', onPageHide)
    return () => {
      onPageHide(); disposed = true
      window.removeEventListener('pagehide', onPageHide)
      window.clearInterval(timer); window.clearInterval(poll)
      playerRef.current = null; player?.destroy(); parent.replaceChildren()
    }
  }, [videoId, episodeId, attempt, autoplay, nativeControls])

  useEffect(() => {
    const update = () => {
      const active = document.fullscreenElement === shell.current
      try { start.current = playerRef.current?.getCurrentTime() ?? start.current } catch { /* player indisponível */ }
      resume.current = playbackState.current === 1 || playbackState.current === 3
      setFullscreen(active)
    }
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])

  useEffect(() => {
    if (!expanded) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') closeExpanded() }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', onKey) }
  }, [expanded])

  function rememberPlayback() {
    try { start.current = playerRef.current?.getCurrentTime() ?? time } catch { start.current = time }
    resume.current = playbackState.current === 1 || playbackState.current === 3
  }
  function closeExpanded() {
    rememberPlayback()
    setExpanded(false)
  }

  function togglePlay() {
    if (state === 1 || state === 3) playerRef.current?.pauseVideo()
    else if (!introDone.current) beginIntro()
    else playerRef.current?.playVideo()
  }
  function replay() {
    setEnded(false); setCountdown(null); setCancelled(false)
    introDone.current = false; restartAfterIntro.current = true
    beginIntro()
  }
  function seek(value: number) {
    const next = Math.max(0, Math.min(duration || 0, value))
    setTime(next); playerRef.current?.seekTo(next, true)
  }
  function changeMode() {
    rememberPlayback()
    seeking.current = false
    setNative(value => !value)
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    else if (expanded) closeExpanded()
    else if (shell.current?.requestFullscreen) {
      void shell.current.requestFullscreen().catch(() => { rememberPlayback(); setExpanded(true) })
    } else { rememberPlayback(); setExpanded(true) }
  }
  function toggleMute() {
    if (muted || volume === 0) {
      if (volume === 0) playerRef.current?.setVolume(70)
      playerRef.current?.unMute(); setMuted(false)
    } else { playerRef.current?.mute(); setMuted(true) }
  }
  return <div className={'stream-player' + (expanded ? ' stream-expanded' : '')} ref={shell}>
    {expanded && <button type="button" className="stream-button stream-expanded-exit" onClick={closeExpanded}>Sair da tela cheia</button>}
    <div className="player-shell">
      <div className={'player-host' + ((!ready || ended || introActive) && !error ? ' player-host-concealed' : '')} ref={host} hidden={Boolean(error)} />
      {!error && introActive && <CinematicIntro onSkip={finishIntro} />}
      {!error && !ready && !introActive && <div className="stream-message stream-loading" role="status">
        <span className="stream-mark" aria-hidden="true">2%</span><strong>Carregando episódio</strong><span>Preparando a reprodução…</span>
      </div>}
      {!error && ended && <div className="stream-message stream-ended" role="region" aria-label="Episódio encerrado">
        <span className="stream-mark" aria-hidden="true">2%</span><strong>Episódio encerrado</strong>
        {countdown !== null && <span role="status">Próximo episódio em {countdown}s</span>}
        <div className="stream-end-actions">
          <button type="button" className="stream-button primary-control" onClick={replay}>Rever episódio</button>
          {hasNext && <button type="button" className="stream-button" onClick={onEnded}>Próximo episódio</button>}
          {countdown !== null && <button type="button" className="stream-button" onClick={() => setCancelled(true)}>Cancelar avanço</button>}
        </div>
      </div>}
      {error && <div className="player-error" role="alert"><p>{error}</p><button className="button secondary" onClick={() => setAttempt(n => n+1)}>Tentar novamente</button>
        <a className="button secondary" href={'https://www.youtube.com/watch?v=' + videoId} target="_blank" rel="noreferrer">Abrir no YouTube ↗</a></div>}
    </div>
    {!error && !presentation && !introActive && <div className="stream-controls" aria-label="Controles de reprodução">
      {buffering && !ended && <div className="stream-buffering" role="status">Carregando vídeo…</div>}
      {!native && <>
        <div className="stream-timeline">
          <span>{timeLabel(time)}</span>
          <input aria-label="Posição do vídeo" type="range" min={0} max={duration || 1} step={1} value={Math.min(time, duration || 1)} disabled={!ready || !duration}
            onPointerDown={() => { seeking.current = true }}
            onPointerUp={() => { seeking.current = false; seek(time) }}
            onPointerCancel={() => { seeking.current = false }}
            onChange={e => { const next = Number(e.target.value); setTime(next); if (!seeking.current) seek(next) }} />
          <span>{timeLabel(duration)}</span>
        </div>
        <div className="stream-actions">
          <button type="button" className="stream-button primary-control" disabled={!ready} onClick={togglePlay} aria-label={state === 1 || state === 3 ? 'Pausar' : 'Reproduzir'}>{state === 1 || state === 3 ? 'Ⅱ' : '▶'}</button>
          <button type="button" className="stream-button" disabled={!ready} onClick={() => seek(time - 10)} aria-label="Voltar 10 segundos">−10s</button>
          <button type="button" className="stream-button" disabled={!ready} onClick={() => seek(time + 10)} aria-label="Avançar 10 segundos">+10s</button>
          <button type="button" className="stream-button" disabled={!ready} onClick={toggleMute} aria-label={muted || volume === 0 ? 'Ativar som' : 'Silenciar'}>{muted || volume === 0 ? 'Sem som' : 'Som'}</button>
          <input className="stream-volume" aria-label="Volume" type="range" min={0} max={100} value={muted ? 0 : volume} disabled={!ready}
            onChange={e => { const v = Number(e.target.value); setVolume(v); playerRef.current?.setVolume(v); if (v > 0) { playerRef.current?.unMute(); setMuted(false) } }} />
          <div className="stream-spacer" />
          <button type="button" className="stream-button" aria-expanded={settings} onClick={() => setSettings(v => !v)}>Velocidade</button>
          <button type="button" className="stream-button" onClick={toggleFullscreen}>{fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}</button>
        </div>
        {settings && <div className="stream-menu" aria-label="Velocidade de reprodução">
          {rates.map(r => <button type="button" key={r} aria-pressed={rate === r} onClick={() => { playerRef.current?.setPlaybackRate(r); setRate(r); setSettings(false) }}>{r}× {rate === r ? '✓' : ''}</button>)}
        </div>}
      </>}
      <button type="button" className="stream-button youtube-mode" onClick={changeMode}>{native ? 'Voltar aos controles 2%' : 'Legendas e qualidade no YouTube'}</button>
    </div>}
  </div>
}
