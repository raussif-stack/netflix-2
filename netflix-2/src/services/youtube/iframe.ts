export interface YouTubePlayer {
  getCurrentTime(): number
  getDuration(): number
  getVolume(): number
  isMuted(): boolean
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  setVolume(volume: number): void
  mute(): void
  unMute(): void
  getPlaybackRate(): number
  getAvailablePlaybackRates(): number[]
  setPlaybackRate(rate: number): void
  destroy(): void
}
interface PlayerEvent { target: YouTubePlayer; data: number }
interface YouTubeAPI {
  Player: new (element: HTMLElement, options: {
    host: string; videoId: string; width: string; height: string
    playerVars: Record<string, string | number>
    events: { onReady: (event: PlayerEvent) => void; onStateChange: (event: PlayerEvent) => void; onError: (event: PlayerEvent) => void }
  }) => YouTubePlayer
}
declare global {
  interface Window { YT?: YouTubeAPI; onYouTubeIframeAPIReady?: () => void }
}
let pending: Promise<YouTubeAPI> | undefined
export function loadYouTube(): Promise<YouTubeAPI> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (pending) return pending
  pending = new Promise<YouTubeAPI>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      document.querySelector('script[data-youtube-api]')?.remove()
      pending = undefined
      reject(new Error('Tempo esgotado ao carregar o YouTube.'))
    }, 20000)
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout)
      if (window.YT?.Player) resolve(window.YT)
      else { pending = undefined; reject(new Error('API indisponível.')) }
    }
    let script = document.querySelector<HTMLScriptElement>('script[data-youtube-api]')
    if (!script) {
      script = document.createElement('script')
      script.dataset.youtubeApi = 'true'
      script.src = 'https://www.youtube.com/iframe_api'
      document.head.appendChild(script)
    }
    script.addEventListener('error', () => {
      window.clearTimeout(timeout); script?.remove(); pending = undefined
      reject(new Error('Não foi possível carregar o YouTube.'))
    }, { once: true })
  })
  return pending
}
