import { POSES } from '../data/poses'

const SEGS: [number, number, number?][] = [[1, 0], [1, 2], [2, 3], [3, 4], [2, 5, 0.4], [5, 6, 0.4], [1, 7], [7, 8]]

export function ExerciseAnim({ anim, size = 240, still = false }: { anim: string; size?: number; still?: boolean }) {
  const [A, B] = POSES[anim] ?? POSES.reach
  const dur = 2.4
  const attr = (name: string, a: number, b: number) =>
    still ? null : <animate attributeName={name} dur={`${dur}s`} repeatCount="indefinite" values={`${a};${b};${a}`} keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
  const prop = anim === 'chair' || anim === 'dips' ? 'chair' : anim === 'wallpush' ? 'wall150' : anim === 'wallsit' ? 'wall66' : null
  return (
    <svg viewBox="0 0 200 120" width={size} height={size * 0.6} fill="none" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="6" y1="109" x2="194" y2="109" stroke="rgb(var(--mut))" strokeOpacity=".35" strokeWidth="1.5" />
      {prop === 'chair' && <path d="M62 60V108M62 82H108M106 82V108" stroke="rgb(var(--mut))" strokeOpacity=".7" strokeWidth="3" />}
      {prop === 'wall150' && <line x1="152" y1="8" x2="152" y2="109" stroke="rgb(var(--mut))" strokeOpacity=".7" strokeWidth="3" />}
      {prop === 'wall66' && <line x1="66" y1="8" x2="66" y2="109" stroke="rgb(var(--mut))" strokeOpacity=".7" strokeWidth="3" />}
      {SEGS.map(([i, j, op], n) => (
        <line key={n} strokeWidth={i === 1 && j === 2 ? 4.6 : undefined} x1={A[i * 2]} y1={A[i * 2 + 1]} x2={A[j * 2]} y2={A[j * 2 + 1]} opacity={op ?? 1}>
          {attr('x1', A[i * 2], B[i * 2])}{attr('y1', A[i * 2 + 1], B[i * 2 + 1])}
          {attr('x2', A[j * 2], B[j * 2])}{attr('y2', A[j * 2 + 1], B[j * 2 + 1])}
        </line>
      ))}
      <circle cx={A[0]} cy={A[1]} r="9" fill="#38BDF8" fillOpacity=".15">
        {attr('cx', A[0], B[0])}{attr('cy', A[1], B[1])}
      </circle>
    </svg>
  )
}
