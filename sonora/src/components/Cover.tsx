/** Portada generativa: degradado + una forma según la semilla. Original, sin imágenes. */
export default function Cover({ seed, hue, className = '', round = false }: { seed: number; hue: number; className?: string; round?: boolean }) {
  const v = seed % 4
  const a = `hsl(${hue} 78% 58%)`
  const b = `hsl(${(hue + 55) % 360} 70% 34%)`
  return (
    <div
      className={`relative overflow-hidden shrink-0 ${round ? 'rounded-full' : ''} ${className}`}
      style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
      aria-hidden
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" fill="none">
        {v === 0 && [18, 32, 46].map((r) => <circle key={r} cx="68" cy="34" r={r} stroke="#fff" strokeOpacity=".22" strokeWidth="3" />)}
        {v === 1 && [0, 1, 2, 3].map((i) => <path key={i} d={`M-10 ${70 + i * 14} L110 ${20 + i * 14}`} stroke="#fff" strokeOpacity={0.14 + i * 0.05} strokeWidth="9" />)}
        {v === 2 && (
          <>
            <circle cx="50" cy="52" r="26" fill="#fff" fillOpacity=".22" />
            <rect x="0" y="62" width="100" height="40" fill="#000" fillOpacity=".25" />
          </>
        )}
        {v === 3 && (
          <>
            <path d="M10 90 L45 25 L80 90Z" fill="#fff" fillOpacity=".2" />
            <path d="M45 90 L72 42 L100 90Z" fill="#000" fillOpacity=".2" />
          </>
        )}
      </svg>
    </div>
  )
}
