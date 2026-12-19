import { useState } from 'react'

/** Barra deslizante accesible. onCommit se llama al soltar (para no hacer seek en cada píxel). */
export default function Slider({
  value, max, onCommit, label, fill = '#fff', big = false, disabled = false, step = 0.1,
}: { value: number; max: number; onCommit: (v: number) => void; label: string; fill?: string; big?: boolean; disabled?: boolean; step?: number }) {
  const [drag, setDrag] = useState<number | null>(null)
  const v = drag ?? value
  const pct = max > 0 ? Math.min(100, (v / max) * 100) : 0
  const commit = () => { if (drag !== null) { onCommit(drag); setDrag(null) } }
  return (
    <input
      type="range" className={`sl ${big ? 'big' : ''}`} min={0} max={max || 1} step={step} value={v} disabled={disabled}
      aria-label={label}
      style={{ ['--p' as string]: `${pct}%`, ['--fill' as string]: fill }}
      onChange={(e) => setDrag(Number(e.target.value))}
      onPointerUp={commit} onKeyUp={commit} onBlur={commit} onTouchEnd={commit}
    />
  )
}
