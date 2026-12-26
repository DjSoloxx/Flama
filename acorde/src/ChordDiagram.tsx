import { shapeFor } from './lib/chords'

export function ChordDiagram({ name, size = 84, onClick }: { name: string; size?: number; onClick?: () => void }) {
  const shape = shapeFor(name)
  const W = 64, H = 78, x0 = 10, x1 = 54, y0 = 16, gap = 12
  const sx = (i: number) => x0 + ((x1 - x0) / 5) * i
  return (
    <button className="chip-diagram" onClick={onClick} style={{ width: size }} aria-label={'Acorde ' + name}>
      <div className="chip-name">{name}</div>
      {shape ? (
        <svg viewBox={`0 0 ${W} ${H}`} width={size - 12}>
          {shape.base === 1 ? <line x1={x0} x2={x1} y1={y0} y2={y0} stroke="#d4d4d8" strokeWidth="3" /> : <text x={0} y={y0 + 10} fontSize="8" fill="#8e8e93">{shape.base}</text>}
          {[0, 1, 2, 3, 4].map(f => <line key={f} x1={x0} x2={x1} y1={y0 + f * gap + (f === 0 ? 0 : 0)} y2={y0 + f * gap} stroke="#48484a" strokeWidth="1" />)}
          {[0, 1, 2, 3, 4, 5].map(i => <line key={i} x1={sx(i)} x2={sx(i)} y1={y0} y2={y0 + 4 * gap} stroke="#636366" strokeWidth="1" />)}
          {shape.frets.map((f, i) =>
            f < 0 ? <text key={i} x={sx(i)} y={y0 - 4} fontSize="8" textAnchor="middle" fill="#8e8e93">x</text>
              : f === 0 ? <circle key={i} cx={sx(i)} cy={y0 - 6} r="3" fill="none" stroke="#d4d4d8" />
                : <circle key={i} cx={sx(i)} cy={y0 + (f - shape.base + 0.5) * gap} r="4.2" className="dot" />)}
        </svg>
      ) : <div className="muted small">—</div>}
    </button>
  )
}
