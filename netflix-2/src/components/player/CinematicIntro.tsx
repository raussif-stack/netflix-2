import { BrandWordmark } from '@/components/common/BrandWordmark'
import './cinematic-intro.css'

export const INTRO_DURATION = 8000

export function CinematicIntro({ onSkip }: { onSkip: () => void }) {
  return <div className="cinematic-intro" role="region" aria-label="Abertura da NETFLIX 2%">
    <div className="episode-intro-scene" aria-hidden="true">
      <svg className="episode-intro-orbit" viewBox="0 0 400 400" fill="none">
        <circle cx="200" cy="200" r="175" stroke="currentColor" strokeWidth="1" strokeDasharray="2 8" />
        <circle cx="200" cy="200" r="151" stroke="currentColor" strokeWidth=".7" />
        <path d="M200 17v18m0 330v18M17 200h18m330 0h18" stroke="currentColor" />
      </svg>
      <div className="episode-intro-lockup">
        <span className="episode-intro-prefix">A</span>
        <BrandWordmark />
        <span className="episode-intro-caption">APRESENTA</span>
      </div>
    </div>
    <span className="sr-only">A NETFLIX 2% apresenta</span>
    <button type="button" className="intro-skip" onClick={onSkip}>Pular abertura</button>
  </div>
}
