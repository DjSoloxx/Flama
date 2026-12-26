const P: Record<string, string> = {
  now: 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zm11-2a3 3 0 11-6 0 3 3 0 016 0z',
  list: 'M4 6h16M4 12h16M4 18h10',
  mic: 'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4',
  tuner: 'M3 12h3l2-6 3 12 3-9 2 3h5',
  chords: 'M5 4h14v16H5zM5 9.3h14M5 14.7h14M10 4v16M14.5 4v16',
  cfg: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  play: 'M7 4l13 8-13 8z',
  pause: 'M7 4h4v16H7zM13 4h4v16h-4z',
  next: 'M5 4l10 8-10 8zM18 4v16',
  prev: 'M19 4L9 12l10 8zM6 4v16',
  plus: 'M12 5v14M5 12h14',
  back: 'M15 5l-7 7 7 7',
  save: 'M5 3h11l3 3v15H5zM8 3v6h7M8 21v-7h8v7',
  rec: 'M12 7a5 5 0 100 10 5 5 0 000-10z',
  stop: 'M6 6h12v12H6z',
}
const FILLED = new Set(['play', 'pause', 'rec', 'stop'])

export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const fill = FILLED.has(name)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke={fill && name !== 'next' && name !== 'prev' ? 'none' : 'currentColor'}
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>
  )
}
