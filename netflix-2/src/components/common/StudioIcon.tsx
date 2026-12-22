type IconName = 'search' | 'sun' | 'moon' | 'user' | 'arrow-left' | 'arrow-right' | 'bookmark'
export function StudioIcon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19" /></>,
    moon: <path d="M20 15.2A8.5 8.5 0 0 1 8.8 4a8.5 8.5 0 1 0 11.2 11.2Z" />,
    user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.6-4.1 3-6 7-6s6.4 1.9 7 6" /></>,
    'arrow-left': <path d="m14 6-6 6 6 6M8 12h13" />,
    'arrow-right': <path d="m10 6 6 6-6 6M3 12h13" />,
    bookmark: <path d="M6 4h12v17l-6-4-6 4Z" />,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}
