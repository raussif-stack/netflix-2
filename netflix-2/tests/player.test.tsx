import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { YouTubePlayer } from '@/components/player/YouTubePlayer'

const mock = vi.hoisted(() => ({
  options: null as null | { playerVars: Record<string, string | number>; events: { onReady: (event: { target: unknown }) => void; onStateChange: (event: { data: number }) => void } },
  player: {
    getCurrentTime: vi.fn(() => 30), getDuration: vi.fn(() => 120),
    getVolume: vi.fn(() => 80), isMuted: vi.fn(() => false),
    getPlaybackRate: vi.fn(() => 1), getAvailablePlaybackRates: vi.fn(() => [0.5, 1, 2]),
    playVideo: vi.fn(), pauseVideo: vi.fn(), seekTo: vi.fn(), setVolume: vi.fn(),
    mute: vi.fn(), unMute: vi.fn(), setPlaybackRate: vi.fn(), destroy: vi.fn(),
  },
}))
vi.mock('@/services/youtube/iframe', () => ({
  loadYouTube: async () => ({
    Player: class {
      constructor(_target: unknown, options: NonNullable<typeof mock.options>) {
        mock.options = options
        queueMicrotask(() => options.events.onReady({ target: mock.player }))
        return mock.player
      }
    },
  }),
}))

describe('controles do player', () => {
  beforeAll(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  })
  afterAll(() => vi.restoreAllMocks())
  beforeEach(() => { vi.clearAllMocks(); mock.options = null })
  it('oferece narração manual quando o navegador bloqueia o áudio', async () => {
    const play = vi.mocked(HTMLMediaElement.prototype.play)
    play.mockRejectedValueOnce(new Error('Autoplay bloqueado'))
    render(<YouTubePlayer videoId="abcdefghijk" episodeId="ep" initialSeconds={0} autoplay onProgress={vi.fn()} onEnded={vi.fn()} />)
    const enable = await screen.findByRole('button', { name: 'Ouvir narração' })
    await userEvent.click(enable)
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Ouvir narração' })).toBeNull())
  })
  it('reproduz a abertura por oito segundos antes do episódio', async () => {
    vi.useFakeTimers()
    try {
      render(<YouTubePlayer videoId="abcdefghijk" episodeId="ep" initialSeconds={0} autoplay onProgress={vi.fn()} onEnded={vi.fn()} />)
      await act(async () => { await Promise.resolve(); await Promise.resolve() })
      expect(screen.getByRole('region', { name: 'Abertura da NETFLIX 2%' })).toBeTruthy()
      expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()
      expect(mock.player.playVideo).not.toHaveBeenCalled()
      act(() => { vi.advanceTimersByTime(7999) })
      expect(mock.player.playVideo).not.toHaveBeenCalled()
      act(() => { vi.advanceTimersByTime(1) })
      expect(mock.player.playVideo).toHaveBeenCalledOnce()
      expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled()
    } finally { vi.useRealTimers() }
  })
  it('mostra carregamento e permite cancelar o avanço de 10 segundos', async () => {
    vi.useFakeTimers()
    const next = vi.fn()
    try {
      render(<YouTubePlayer videoId="abcdefghijk" episodeId="ep" initialSeconds={0} hasNext autoNext onProgress={vi.fn()} onEnded={next} />)
      expect(screen.getByText('Carregando episódio')).toBeTruthy()
      await act(async () => { await Promise.resolve(); await Promise.resolve() })
      act(() => mock.options?.events.onStateChange({ data: 0 }))
      expect(screen.getByText('Próximo episódio em 10s')).toBeTruthy()
      act(() => { vi.advanceTimersByTime(3000) })
      expect(screen.getByText('Próximo episódio em 7s')).toBeTruthy()
      act(() => screen.getByRole('button', { name: 'Cancelar avanço' }).click())
      act(() => { vi.advanceTimersByTime(12000) })
      expect(next).not.toHaveBeenCalled()
      act(() => screen.getByRole('button', { name: 'Próximo episódio' }).click())
      expect(next).toHaveBeenCalledOnce()
    } finally { vi.useRealTimers() }
  })
  it('avança após dez segundos quando a reprodução automática está ativa', async () => {
    vi.useFakeTimers()
    const next = vi.fn()
    try {
      render(<YouTubePlayer videoId="abcdefghijk" episodeId="ep" initialSeconds={0} hasNext autoNext onProgress={vi.fn()} onEnded={next} />)
      await act(async () => { await Promise.resolve(); await Promise.resolve() })
      act(() => mock.options?.events.onStateChange({ data: 0 }))
      act(() => { vi.advanceTimersByTime(10000) })
      expect(next).toHaveBeenCalledOnce()
    } finally { vi.useRealTimers() }
  })
  it('usa a área inteira na apresentação e restaura os controles ao sair', async () => {
    const { container } = render(<YouTubePlayer videoId="abcdefghijk" episodeId="ep" initialSeconds={0} onProgress={vi.fn()} onEnded={vi.fn()} />)
    const shell = container.firstElementChild as HTMLDivElement
    Object.defineProperty(shell, 'requestFullscreen', { configurable: true, value: vi.fn(async () => {
      Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: shell })
      document.dispatchEvent(new Event('fullscreenchange'))
    }) })
    await waitFor(() => expect((screen.getByRole('button', { name: 'Reproduzir' }) as HTMLButtonElement).disabled).toBe(false))
    await userEvent.click(screen.getByRole('button', { name: 'Tela cheia' }))
    await waitFor(() => expect(mock.options?.playerVars.controls).toBe(1))
    expect(screen.queryByLabelText('Controles de reprodução')).toBeNull()
    act(() => {
      Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null })
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    await waitFor(() => expect(mock.options?.playerVars.controls).toBe(0))
    expect(screen.getByLabelText('Controles de reprodução')).toBeTruthy()
  })
  it('controla reprodução e permite acessar as opções do YouTube', async () => {
    render(<YouTubePlayer videoId="abcdefghijk" episodeId="ep" initialSeconds={0} onProgress={vi.fn()} onEnded={vi.fn()} />)
    const play = screen.getByRole('button', { name: 'Reproduzir' })
    await waitFor(() => expect((play as HTMLButtonElement).disabled).toBe(false))
    await userEvent.click(play)
    expect(screen.getByRole('region', { name: 'Abertura da NETFLIX 2%' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Pular abertura' }))
    expect(mock.player.playVideo).toHaveBeenCalled()
    act(() => mock.options?.events.onStateChange({ data: 1 }))
    await userEvent.click(await screen.findByRole('button', { name: 'Pausar' }))
    expect(mock.player.pauseVideo).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Avançar 10 segundos' }))
    expect(mock.player.seekTo).toHaveBeenCalledWith(40, true)
    await userEvent.click(screen.getByRole('button', { name: 'Velocidade' }))
    await userEvent.click(screen.getByRole('button', { name: /2×/ }))
    expect(mock.player.setPlaybackRate).toHaveBeenCalledWith(2)
    await userEvent.click(screen.getByRole('button', { name: 'Legendas e qualidade no YouTube' }))
    await screen.findByRole('button', { name: 'Voltar aos controles 2%' })
    await waitFor(() => expect(mock.player.destroy).toHaveBeenCalled())
  })
})
