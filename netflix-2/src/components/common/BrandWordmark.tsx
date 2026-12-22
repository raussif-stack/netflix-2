export function BrandWordmark({ letterClassName = '' }: { letterClassName?: string }) {
  return <span className="brand-wordmark" aria-label="NETFLIX 2%">
    {Array.from('NETFLIX 2%').map((letter, index) => {
      const character = letter === ' ' ? '\u00a0' : letter
      return <span key={index} aria-hidden="true" data-letter={character}
        className={'brand-letter ' + (index > 7 ? 'brand-letter-accent ' : '') + letterClassName}
        style={{ '--letter-index': index } as CSSProperties}>
        <span className="brand-letter-fill">{character}</span>
      </span>
    })}
  </span>
}
import type { CSSProperties } from 'react'

