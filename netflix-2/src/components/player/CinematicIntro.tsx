import { useId } from 'react'
import type { CSSProperties } from 'react'
import './cinematic-intro.css'

export const INTRO_DURATION = 8000

export function CinematicIntro({ onSkip }: { onSkip: () => void }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const slices = Array.from({ length: 36 }, (_, i) => i)
  return <div className="cinematic-intro" role="region" aria-label="Abertura da NETFLIX 2%">
    <svg className="intro-art" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <radialGradient id={id + 'sky'}>
          <stop stopColor="#12374d" /><stop offset=".55" stopColor="#091625" /><stop offset="1" stopColor="#02040a" />
        </radialGradient>
        <linearGradient id={id + 'light'}>
          <stop stopColor="#32d9ff" stopOpacity="0" /><stop offset=".48" stopColor="#6ef3ff" />
          <stop offset=".58" stopColor="#fff" /><stop offset="1" stopColor="#ba58ff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id + 'ink'} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fff" /><stop offset=".5" stopColor="#a5f7ff" /><stop offset="1" stopColor="#55bbff" />
        </linearGradient>
        <filter id={id + 'glow'} x="-30%" y="-100%" width="160%" height="300%">
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <g id={id + 'title'} fill={'url(#' + id + 'ink)'}>
          <text x="500" y="245" textAnchor="middle" textLength="680" lengthAdjust="spacingAndGlyphs" className="intro-title">A NETFLIX 2%</text>
          <text x="500" y="298" textAnchor="middle" className="intro-subtitle">APRESENTA</text>
        </g>
        {slices.map(i => <clipPath key={i} id={id + 'slice' + i}><rect x={140 + i * 20} y="145" width="20.5" height="180" /></clipPath>)}
      </defs>
      <rect width="1000" height="500" fill={'url(#' + id + 'sky)'} />
      <g className="intro-stars">
        {Array.from({ length: 90 }, (_, i) => <circle key={i} cx={(i * 137 + 41) % 1000} cy={(i * 83 + 23) % 500} r={i % 4 === 0 ? 1.5 : .7} fill={i % 3 ? '#8adfff' : '#c8a6ff'} opacity={.2 + (i % 5) * .12} />)}
      </g>
      <g className="intro-beam intro-beam-one"><path d="M-200 330 L1200 110 L1200 125 L-200 345Z" fill={'url(#' + id + 'light)'} /></g>
      <g className="intro-beam intro-beam-two"><path d="M-200 145 L1200 330 L1200 338 L-200 153Z" fill={'url(#' + id + 'light)'} /></g>
      <g className="intro-letter-glow" filter={'url(#' + id + 'glow)'}><use href={'#' + id + 'title'} /></g>
      <g className="intro-fragments">
        {slices.map(i => <g key={i} className="intro-fragment" style={{
          '--fragment-x': (45 + (i * 37) % 150) + 'px',
          '--fragment-y': ((i % 2 ? 1 : -1) * (8 + (i * 19) % 62)) + 'px',
          '--fragment-delay': (i % 7) * 35 + 'ms',
        } as CSSProperties}>
          <g clipPath={'url(#' + id + 'slice' + i + ')'}><use href={'#' + id + 'title'} /></g>
        </g>)}
      </g>
      <g className="intro-streaks" fill={'url(#' + id + 'light)'}>
        {Array.from({ length: 14 }, (_, i) => <rect key={i} x={120 + (i * 73) % 580} y={172 + (i * 29) % 140} width={90 + (i % 4) * 38} height={1 + i % 3} />)}
      </g>
    </svg>
    <span className="sr-only">A NETFLIX 2% apresenta</span>
    <button type="button" className="intro-skip" onClick={onSkip}>Pular abertura</button>
  </div>
}
