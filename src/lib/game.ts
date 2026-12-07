import type { AppState, SessionLog } from './types'
import { addDays, dateKey, diffDays, hash, rng, weekdayIdx, weekStart } from './dates'

/* ───────────── XP y niveles ───────────── */
export const LEVELS = [
  { name: 'Iniciado', min: 0 },
  { name: 'Constante', min: 300 },
  { name: 'Atleta', min: 1000 },
  { name: 'Élite', min: 2500 },
  { name: 'Leyenda', min: 5000 },
]
export const totalXp = (s: AppState) => s.logs.reduce((a, l) => a + l.xp, 0) + s.bonusXp.reduce((a, b) => a + b.xp, 0)
export const xpOn = (s: AppState, date: string) => s.logs.filter((l) => l.date === date).reduce((a, l) => a + l.xp, 0) + s.bonusXp.filter((b) => b.date === date).reduce((a, b) => a + b.xp, 0)
export const xpInWeek = (s: AppState, wk: string) => {
  const end = addDays(wk, 6)
  return s.logs.filter((l) => l.date >= wk && l.date <= end).reduce((a, l) => a + l.xp, 0) + s.bonusXp.filter((b) => b.date >= wk && b.date <= end).reduce((a, b) => a + b.xp, 0)
}
export function levelInfo(xp: number) {
  let i = 0
  LEVELS.forEach((l, idx) => { if (xp >= l.min) i = idx })
  const cur = LEVELS[i], next = LEVELS[i + 1]
  return { index: i, name: cur.name, next: next?.name, base: cur.min, target: next?.min ?? cur.min, progress: next ? (xp - cur.min) / (next.min - cur.min) : 1 }
}
export const sessionXp = (kind: string, minutes: number) => (kind === 'pausa' ? 15 + minutes * 2 : 20 + Math.round(minutes * 5))

/* ───────────── Racha ───────────── */
/** Reconcilia la racha con el día de hoy: consume protectores o la reinicia */
export function reconcileStreak(d: AppState, today = dateKey()) {
  const st = d.streak
  if (!st.lastDate) return
  const gap = diffDays(st.lastDate, today) - 1 // días completos sin actividad
  if (gap <= 0) return
  if (st.freezes >= gap) {
    st.freezes -= gap
    for (let i = 1; i <= gap; i++) st.frozenDates.push(addDays(st.lastDate, i))
    st.lastDate = addDays(st.lastDate, gap) // la racha "se sostiene" hasta ayer
    st.lostNote = `Protector de racha usado${gap > 1 ? ` (${gap})` : ''}. Tu racha sigue viva.`
  } else if (st.count > 0) {
    st.lostNote = `Racha reiniciada. Era de ${st.count} día${st.count > 1 ? 's' : ''}. Empezamos otra, sin drama.`
    st.count = 0
    st.freezes = 0
    st.lastDate = null
  }
}
/** Registra actividad hoy. Devuelve true si gana protector */
export function registerActivity(d: AppState, today = dateKey()): boolean {
  const st = d.streak
  if (st.lastDate === today) return false
  st.count = st.lastDate ? st.count + 1 : 1
  st.lastDate = today
  st.best = Math.max(st.best, st.count)
  st.lostNote = undefined
  if (st.count % 7 === 0 && st.freezes < 2) { st.freezes += 1; return true }
  return false
}
export const streakActiveToday = (s: AppState, today = dateKey()) => s.streak.lastDate === today
export const currentStreak = (s: AppState, today = dateKey()) => {
  const st = s.streak
  if (!st.lastDate) return 0
  return diffDays(st.lastDate, today) <= 1 ? st.count : st.freezes >= diffDays(st.lastDate, today) - 1 ? st.count : 0
}

/* ───────────── Logros ───────────── */
export interface Ach { id: string; name: string; desc: string; icon: string }
export const ACHIEVEMENTS: Ach[] = [
  { id: 'first', name: 'Primera sesión', desc: 'Completa tu primera sesión', icon: 'Flag' },
  { id: 'streak7', name: 'Una semana', desc: 'Racha de 7 días', icon: 'Flame' },
  { id: 'streak30', name: 'Un mes', desc: 'Racha de 30 días', icon: 'CalendarCheck' },
  { id: 'streak100', name: 'Cien días', desc: 'Racha de 100 días', icon: 'Crown' },
  { id: 'xp1000', name: '1000 XP', desc: 'Acumula 1000 XP', icon: 'Zap' },
  { id: 'early', name: 'Madrugador', desc: 'Entrena antes de las 8:00', icon: 'Sunrise' },
  { id: 'night', name: 'Noctámbulo', desc: 'Entrena después de las 22:00', icon: 'Moon' },
  { id: 'exam', name: 'Superviviente de exámenes', desc: 'Haz una pausa activa en día de examen', icon: 'GraduationCap' },
  { id: 'perfect', name: 'Semana perfecta', desc: 'Cumple todos los días de entreno de una semana', icon: 'Trophy' },
]
function perfectWeek(s: AppState): boolean {
  const need = s.profile?.days ?? 3
  const by: Record<string, Set<string>> = {}
  for (const l of s.logs) (by[weekStart(l.date)] ??= new Set()).add(l.date)
  return Object.values(by).some((set) => set.size >= need)
}
export function evaluateAchievements(d: AppState, today: string, log?: SessionLog): string[] {
  const got: string[] = []
  const unlock = (id: string) => { if (!d.unlocked[id]) { d.unlocked[id] = today; got.push(id) } }
  if (d.logs.length >= 1) unlock('first')
  if (d.streak.best >= 7) unlock('streak7')
  if (d.streak.best >= 30) unlock('streak30')
  if (d.streak.best >= 100) unlock('streak100')
  if (totalXp(d) >= 1000) unlock('xp1000')
  if (log && log.hour >= 4 && log.hour < 8) unlock('early')
  if (log && (log.hour >= 22 || log.hour < 4)) unlock('night')
  if (log && log.kind === 'pausa' && log.examDay) unlock('exam')
  if (perfectWeek(d)) unlock('perfect')
  return got
}

/* ───────────── Retos semanales ───────────── */
export interface Challenge { id: string; title: string; target: number; unit: string; value: number; reward: number; claimed: boolean; claimKey: string }
const weekLogs = (s: AppState, wk: string) => s.logs.filter((l) => l.date >= wk && l.date <= addDays(wk, 6))
export function challengesFor(s: AppState, wk: string): Challenge[] {
  const logs = weekLogs(s, wk)
  const pool = [
    { id: 'sess3', title: 'Completa 3 sesiones', target: 3, unit: 'sesiones', val: logs.length, reward: 40 },
    { id: 'min60', title: 'Suma 60 minutos', target: 60, unit: 'min', val: logs.reduce((a, l) => a + l.minutes, 0), reward: 50 },
    { id: 'core2', title: 'Dos sesiones de core', target: 2, unit: 'sesiones', val: logs.filter((l) => l.kind === 'core').length, reward: 30 },
    { id: 'cardio2', title: 'Dos sesiones de cardio', target: 2, unit: 'sesiones', val: logs.filter((l) => l.kind === 'cardio').length, reward: 30 },
    { id: 'days4', title: 'Activo 4 días distintos', target: 4, unit: 'días', val: new Set(logs.map((l) => l.date)).size, reward: 50 },
    { id: 'strong2', title: 'Dos sesiones de fuerza', target: 2, unit: 'sesiones', val: logs.filter((l) => l.kind === 'fuerza').length, reward: 30 },
    { id: 'pausa', title: 'Una pausa activa', target: 1, unit: 'pausa', val: logs.filter((l) => l.kind === 'pausa' || l.kind === 'movilidad').length, reward: 20 },
  ]
  const r = rng(hash(wk))
  const picked = [pool[0], ...pool.slice(1).sort(() => r() - 0.5).slice(0, 2)]
  return picked.map((c) => {
    const key = `${wk}:${c.id}`
    return { id: c.id, title: c.title, target: c.target, unit: c.unit, value: Math.min(c.val, c.target), reward: c.reward, claimed: !!s.claimed[key], claimKey: key }
  })
}

/* ───────────── Liga ───────────── */
export const DIVISIONS = ['Bronce', 'Plata', 'Oro', 'Platino', 'Diamante']
const NAMES = ['Lucía M.', 'Carlos R.', 'Marta G.', 'Pablo S.', 'Irene T.', 'Álvaro D.', 'Sara P.', 'Hugo L.', 'Clara V.', 'Diego F.', 'Noa B.', 'Adrián C.', 'Paula N.', 'Mario E.']
export interface Row { name: string; xp: number; you?: boolean }
export function standings(s: AppState, wk: string, div: number, now: Date = new Date(), final = false): Row[] {
  const you = xpInWeek(s, wk)
  const frac = final ? 1 : Math.min(1, (weekdayIdx(dateKey(now)) + 0.6) / 7)
  const rows: Row[] = NAMES.map((name) => {
    const r = rng(hash(name + wk + div))
    const target = 90 + div * 55 + r() * 260
    return { name, xp: Math.round(target * frac * (0.85 + r() * 0.3)) }
  })
  rows.push({ name: 'Tú', xp: you, you: true })
  return rows.sort((a, b) => b.xp - a.xp)
}
export function reconcileLeague(d: AppState, today = dateKey()) {
  const wk = weekStart(today)
  const lg = d.league
  if (!lg.weekKey) { lg.weekKey = wk; return }
  if (lg.weekKey === wk) return
  // Cierra la semana anterior
  const rows = standings(d, lg.weekKey, lg.div, new Date(), true)
  const rank = rows.findIndex((r) => r.you) + 1
  const prev = lg.div
  if (rank <= 3 && lg.div < DIVISIONS.length - 1) lg.div += 1
  else if (rank > rows.length - 3 && lg.div > 0) lg.div -= 1
  lg.note = lg.div > prev ? `Ascenso a ${DIVISIONS[lg.div]}: terminaste ${rank}º.` : lg.div < prev ? `Descenso a ${DIVISIONS[lg.div]}: terminaste ${rank}º. Se vuelve a subir.` : `Terminaste ${rank}º en ${DIVISIONS[lg.div]}. Te mantienes.`
  lg.weekKey = wk
}

/* ───────────── Coach ───────────── */
const pick = <T,>(a: T[], seed: number) => a[seed % a.length]
export function coachMessage(opts: { kind: string; effort?: string; streak: number; xp: number; gentle?: boolean; exam?: boolean; seed: number }): string {
  const { kind, effort, streak, seed } = opts
  if (opts.exam || kind === 'pausa') return pick(['Cuerpo suelto, cabeza fría. Ahora, a por ese examen.', 'Seis minutos que valen más que otra hora de apuntes con el cuello rígido.', 'Pausa hecha. Tu cerebro te lo agradecerá con interés.'], seed)
  if (streak > 0 && streak % 7 === 0) return `${streak} días seguidos. Eso ya no es suerte, es costumbre.`
  if (opts.gentle) return pick(['Volver es lo difícil y ya lo has hecho. Hoy sin heroicidades.', 'Sin reproches: lo importante es que estás aquí otra vez.'], seed)
  if (effort === 'duro') return pick(['Duro, sí. Mañana bajamos un poco: el objetivo es volver, no sufrir.', 'Si cuesta, es que está funcionando. Hidrátate y descansa.'], seed)
  if (effort === 'facil') return pick(['Demasiado fácil, ¿eh? Tomo nota y subo el nivel.', 'Eso te ha sabido a poco. Perfecto, subiremos la apuesta.'], seed)
  if (streak === 1) return pick(['Primer día de racha. Todo imperio empezó con una sentadilla.', 'La racha ha nacido. Cuídala como a un cargador de móvil.'], seed)
  return pick(['Sesión hecha. El sofá sigue ahí, pero hoy no ha ganado.', 'Constancia sin épica. Así se consiguen los cambios de verdad.', 'Listo. Pequeño esfuerzo, interés compuesto.', 'Otra más al banco. Los exámenes no te van a ganar también esto.'], seed)
}
export const greeting = (h: number) => (h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches')
