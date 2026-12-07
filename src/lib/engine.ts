import { BY_ID, EXERCISES, EQUIP_LABELS, ZONE_LABELS } from '../data/exercises'
import type { AppState, Exercise, Pat, Profile, Session, SessionKind, Step, TestResult } from './types'
import { addDays, dateKey, diffDays, rng, weekdayIdx, weekStart } from './dates'

/* ───────────── Niveles ───────────── */
export interface Levels { upper: number; lower: number; core: number; cardio: number }
const band = (v: number, cuts: number[]) => 1 + cuts.filter((c) => v >= c).length

export function levelsFromTest(t: TestResult, activity: Profile['activity']): Levels {
  const push = t.knees ? Math.min(3, band(t.pushups, [6, 15])) : band(t.pushups, [6, 13, 21, 31])
  const lower = band(t.squats, [20, 36, 51, 66])
  const core = band(t.plank, [20, 41, 71, 111])
  const act = { sedentario: 1, algo: 2, aveces: 3, regular: 4 }[activity]
  const cardio = Math.round((lower + act) / 2)
  const cap = activity === 'sedentario' ? 3 : 5
  const c = (n: number) => Math.max(1, Math.min(cap, n))
  return { upper: c(push), lower: c(lower), core: c(core), cardio: c(cardio) }
}

const PAT_LEVEL: Record<Pat, keyof Levels> = { inf: 'lower', emp: 'upper', tir: 'upper', core: 'core', card: 'cardio', mov: 'cardio' }
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))

export interface Ctx { p: Profile; s: AppState; gentle: boolean }
const levelFor = (ctx: Ctx, pat: Pat) => {
  const base = levelsFromTest(ctx.p.test, ctx.p.activity)[PAT_LEVEL[pat]]
  return clamp(base + ctx.s.lvlAdj - (ctx.gentle ? 1 : 0), 1, 5)
}
export const overallLevel = (p: Profile) => {
  const l = levelsFromTest(p.test, p.activity)
  return clamp(Math.round((l.upper + l.lower + l.core + l.cardio) / 4), 1, 5)
}

/* ───────────── Filtrado ───────────── */
function hasEquip(p: Profile, q: string) {
  if (p.equipment.includes(q as never)) return true
  // mancuernas sustituyen a botellas y mochila
  return p.equipment.includes('mancuernas') && (q === 'botellas' || q === 'mochila')
}
export function isAllowed(e: Exercise, p: Profile, banned: string[]): boolean {
  if (banned.includes(e.id)) return false
  if (e.zones.some((z) => p.issues.includes(z))) return false
  if (p.neighbors && (e.impact === 'alto' || e.noise >= 3)) return false
  if (p.space === 'poco' && e.id === 'patinador') return false
  if (!e.equip.every((q) => hasEquip(p, q))) return false
  if (p.dislikes.includes(e.fam)) return false
  if (p.dislikes.includes('salto') && e.impact === 'alto') return false
  return true
}
const allowedList = (ctx: Ctx) => EXERCISES.filter((e) => isAllowed(e, ctx.p, ctx.s.banned))

/** Si un ejercicio no es válido, busca su alternativa segura por la cadena de regresión/progresión */
export function resolveAllowed(id: string, ctx: Ctx): string | null {
  const seen = new Set<string>()
  const q = [id]
  while (q.length) {
    const cur = q.shift()!
    if (seen.has(cur) || !BY_ID[cur]) continue
    seen.add(cur)
    if (isAllowed(BY_ID[cur], ctx.p, ctx.s.banned)) return cur
    const e = BY_ID[cur]
    if (e.reg) q.push(e.reg)
    if (e.prog) q.push(e.prog)
  }
  return null
}
function applySwap(id: string, ctx: Ctx): string {
  let cur = id
  for (let i = 0; i < 5 && ctx.s.swaps[cur]; i++) cur = ctx.s.swaps[cur]
  if (cur !== id && BY_ID[cur] && isAllowed(BY_ID[cur], ctx.p, ctx.s.banned)) return cur
  return id
}

/** Alternativa equivalente para "Cambiar" / "Me molesta" */
export function findAlternative(exId: string, mode: 'cambiar' | 'molesta', s: AppState, avoid: string[] = []): string | undefined {
  const p = s.profile!
  const e = BY_ID[exId]
  const banned = mode === 'molesta' ? [...s.banned, exId] : s.banned
  const cands = EXERCISES.filter((c) => c.id !== exId && !avoid.includes(c.id) && c.pat === e.pat && c.type === e.type && isAllowed(c, p, banned) && Math.abs(c.level - e.level) <= 2)
    .filter((c) => (mode === 'molesta' && e.zones.length ? !c.zones.some((z) => e.zones.includes(z)) : true))
  const r = rng(exId.length * 977 + s.logs.length * 31 + Object.keys(s.swaps).length)
  const score = (c: Exercise) => Math.abs(c.level - e.level) + (c.fam === e.fam ? 0.8 : 0) + (mode === 'molesta' && c.level > e.level ? 1 : 0) + r() * 0.9
  return cands.sort((a, b) => score(a) - score(b))[0]?.id
}

/* ───────────── Ciclo y calendario ───────────── */
const TRAIN_DAYS: Record<number, number[]> = { 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] }
export const trainingDays = (p: Profile) => TRAIN_DAYS[clamp(p.days, 2, 7)]
const CYCLES: Record<Profile['pref'], SessionKind[]> = {
  mixto: ['fuerza', 'cardio', 'core'],
  cardio: ['cardio', 'fuerza', 'cardio', 'core'],
  fuerza: ['fuerza', 'core', 'fuerza', 'cardio'],
}
export const kindAt = (p: Profile, k: number): SessionKind => CYCLES[p.pref][k % CYCLES[p.pref].length]
export const completedCount = (s: AppState) => s.logs.filter((l) => l.counted).length

export const KIND_LABEL: Record<SessionKind, string> = { fuerza: 'Fuerza', cardio: 'Cardio', core: 'Core', movilidad: 'Movilidad', pausa: 'Pausa activa' }

export function examInfo(s: AppState, today: string) {
  const upcoming = s.exams.filter((d) => d >= today).sort()
  const isDay = s.exams.includes(today)
  const eve = s.exams.includes(addDays(today, 1))
  const next = upcoming[0]
  const near = !!next && diffDays(today, next) <= 7
  return { isDay, eve, next, near, pausa: s.examMode && (isDay || eve) }
}

export function daysSinceLast(s: AppState, today: string): number | null {
  const last = s.logs.length ? s.logs[s.logs.length - 1].date : null
  return last ? diffDays(last, today) : null
}

/* ───────────── Construcción de sesiones ───────────── */
const WARM = ['marcha', 'circulos-hombros', 'rotacion-toracica', 'gato-vaca', 'talones-gluteo', 'rodillas-suaves']
const COOL: Record<SessionKind, string[]> = {
  fuerza: ['estiramiento-cuadriceps', 'estiramiento-isquios', 'apertura-pecho', 'estiramiento-triceps', 'estiramiento-cadera', 'respiracion'],
  cardio: ['estiramiento-gemelos', 'estiramiento-cuadriceps', 'estiramiento-isquios', 'respiracion', 'estiramiento-cadera'],
  core: ['postura-nino', 'torsion-tumbada', 'gato-vaca', 'respiracion'],
  movilidad: ['respiracion'],
  pausa: ['respiracion'],
}
const PAUSA = ['cuello-lateral', 'giro-cuello', 'circulos-hombros', 'encogimiento', 'apertura-pecho', 'rotacion-toracica', 'gato-vaca', 'estiramiento-triceps', 'brazo-cruzado', 'estiramiento-munecas', 'respiracion']
const MOVI = ['gato-vaca', 'postura-nino', 'rotacion-toracica', 'circulos-hombros', 'apertura-pecho', 'estiramiento-cuadriceps', 'estiramiento-isquios', 'estiramiento-cadera', 'estiramiento-gemelos', 'torsion-tumbada', 'mariposa', 'cuello-lateral', 'respiracion']

const timeStep = (id: string, secs: number, phase: Step['phase'], rest: number): Step => ({ exId: id, mode: 'time', secs, phase, rest })

function pickMobility(list: string[], ctx: Ctx, n: number): string[] {
  const out: string[] = []
  for (const id of list) {
    const r = resolveAllowed(id, ctx)
    if (r && BY_ID[r].type !== 'fuerza' && !out.includes(r)) out.push(r)
    if (out.length >= n) break
  }
  return out
}

export function planReasons(p: Profile, s: AppState): string[] {
  const out: string[] = []
  const l = overallLevel(p)
  out.push(`Nivel ${l} de 5 según tu test: empezamos donde estás, no donde “deberías”.`)
  out.push(`${p.minutes} min por sesión, ${p.days} días a la semana.`)
  if (p.neighbors) out.push('Sin saltos: vecinos abajo. Todo el cardio es de bajo impacto y silencioso.')
  if (p.issues.length) out.push(`Cuidamos ${p.issues.map((z) => ZONE_LABELS[z].toLowerCase()).join(', ')}: sin ejercicios que carguen esas zonas.`)
  out.push(p.equipment.length ? `Material: ${p.equipment.map((q) => EQUIP_LABELS[q].toLowerCase()).join(', ')}.` : 'Solo con tu peso corporal. Cero excusas de material.')
  if (p.dislikes.length) out.push('Hemos apartado lo que no te gusta (puedes cambiar cualquier ejercicio sobre la marcha).')
  if (s.banned.length) out.push(`Recordamos ${s.banned.length} ejercicio${s.banned.length > 1 ? 's' : ''} que te molestan${s.banned.length > 1 ? '' : 'a'}.`.replace('molestana', 'molesta'))
  if (s.examMode) out.push('Modo exámenes: en el día del examen y la víspera, solo una pausa activa de 6 minutos.')
  return out
}

/** Ritmo realista de pérdida de peso (kg/semana) */
export function weightPlan(p: Profile) {
  if (!p.weight || !p.targetWeight || p.targetWeight >= p.weight) return null
  const diff = p.weight - p.targetWeight
  const pace = clamp(p.weight * 0.005, 0.25, 0.6) // ~0,5 % del peso por semana
  const weeks = Math.ceil(diff / pace)
  let warn: string | undefined
  if (p.height) {
    const bmi = p.targetWeight / Math.pow(p.height / 100, 2)
    if (bmi < 18.5) warn = 'Tu peso objetivo queda por debajo de un IMC saludable. Mejor consúltalo con un profesional antes de fijarlo.'
  }
  return { diff, pace, weeks, warn }
}

export function buildSession(s: AppState, k: number, opts: { kind?: SessionKind; today?: string; minutes?: number } = {}): Session {
  const p = s.profile!
  const today = opts.today ?? dateKey()
  const last = daysSinceLast(s, today)
  const gentle = last !== null && last >= 4
  const ctx: Ctx = { p, s, gentle }
  const exam = examInfo(s, today)
  const why: string[] = []

  // Dolor fuerte / lesión → solo movilidad suave
  if (p.severePain && !opts.kind) return buildMobility(s, ctx, 'movilidad', k)
  if (opts.kind === 'pausa') return buildMobility(s, ctx, 'pausa', k, exam.isDay || exam.eve)
  if (opts.kind === 'movilidad') return buildMobility(s, ctx, 'movilidad', k)

  const kind = opts.kind ?? kindAt(p, k)
  let M = opts.minutes ?? p.minutes
  if (s.examMode && exam.near && !exam.pausa) { M = Math.min(M, 12); why.push('Época de exámenes: sesión recortada para no quemarte.') }
  if (gentle) { M = Math.max(5, Math.round(M * 0.7)); why.push(`Llevas ${last} días sin entrenar: vuelta suave, sin castigo.`) }
  const mult = s.mult * (gentle ? 0.75 : 1)
  const r = rng(k * 7919 + 13)

  const goalRest = { perder: -5, tonificar: 0, resistencia: -5, energia: 5 }[p.goal]
  const goalCardio = { perder: 5, tonificar: -5, resistencia: 10, energia: -5 }[p.goal]
  const goalReps = { perder: 0, tonificar: 2, resistencia: 2, energia: -1 }[p.goal]

  // Calentamiento / vuelta a la calma
  const warmSecs = clamp(Math.round(M * 60 * 0.14), 40, 180)
  const coolSecs = clamp(Math.round(M * 60 * 0.12), 40, 150)
  const warmIds = pickMobility(WARM, ctx, Math.max(1, Math.round(warmSecs / 35)))
  const coolIds = pickMobility(COOL[kind], ctx, Math.max(1, Math.round(coolSecs / 35)))
  const warm = warmIds.map((id) => timeStep(id, Math.round(warmSecs / warmIds.length), 'warm', 5))
  const cool = coolIds.map((id) => timeStep(id, Math.round(coolSecs / coolIds.length), 'cool', 5))
  const warmTotal = warm.reduce((a, b) => a + b.secs + b.rest, 0)
  const coolTotal = cool.reduce((a, b) => a + b.secs + b.rest, 0)
  const T = Math.max(60, M * 60 - warmTotal - coolTotal)

  // Selección de ejercicios principales
  const all = allowedList(ctx)
  const pickFrom = (pat: Pat, used: string[], type?: Exercise['type']): Exercise | undefined => {
    const lvl = levelFor(ctx, pat)
    let c = all.filter((e) => e.pat === pat && (!type || e.type === type) && !used.includes(e.id))
    const near = c.filter((e) => e.level <= lvl && e.level >= lvl - 1)
    if (near.length) c = near
    else {
      c.sort((a, b) => Math.abs(a.level - lvl) - Math.abs(b.level - lvl))
      c = c.slice(0, 3)
    }
    if (!c.length) return undefined
    // prioriza el nivel exacto y evita repetir familia
    const w = c.map((e) => (e.level === lvl ? 2 : 1) * (used.some((u) => BY_ID[u].fam === e.fam && e.fam !== 'otro') ? 0.3 : 1))
    let t = r() * w.reduce((a, b) => a + b, 0)
    for (let i = 0; i < c.length; i++) { t -= w[i]; if (t <= 0) return c[i] }
    return c[0]
  }

  const isStrength = kind === 'fuerza'
  const lvlMain = levelFor(ctx, isStrength ? 'inf' : kind === 'core' ? 'core' : 'card')
  const reps = clamp(Math.round((7 + lvlMain * 1.5 + goalReps) * mult), 6, 22)
  const work = clamp(Math.round((30 + lvlMain * 4 + (kind === 'cardio' ? goalCardio : 0)) * mult), 24, 60)
  const rest = isStrength ? clamp(30 + goalRest, 20, 45) : kind === 'core' ? 20 : Math.round(work * 0.4)
  const unit = isStrength ? reps * 3.2 + rest : work + rest
  let n = Math.max(3, Math.floor(T / unit))
  let sets = n < 6 ? 1 : n < 12 ? 2 : n < 18 ? 3 : 4
  let nEx = clamp(Math.ceil(n / sets), 2, 7)

  const fIdx = (() => { let c = 0; for (let i = 0; i < k; i++) if (kindAt(p, i) === 'fuerza') c++; return c })()
  const emphasis: Pat[] = fIdx % 2 === 0 ? ['inf', 'emp', 'inf', 'tir', 'inf', 'emp', 'tir'] : ['emp', 'tir', 'inf', 'emp', 'inf', 'tir', 'emp']
  const slots: Pat[] = isStrength ? emphasis.slice(0, nEx) : Array(nEx).fill(kind === 'core' ? 'core' : 'card')
  const chosen: Exercise[] = []
  for (const pat of slots) {
    let e = pickFrom(pat, chosen.map((c) => c.id)) ?? pickFrom(pat, [])
    if (!e && isStrength) e = pickFrom(slots.find((x) => x !== pat) ?? 'inf', chosen.map((c) => c.id))
    if (e) {
      const sw = applySwap(e.id, ctx)
      chosen.push(BY_ID[sw])
    }
  }
  if (!chosen.length) { // sin opciones: cae a movilidad segura
    return buildMobility(s, ctx, 'movilidad', k)
  }
  // sin duplicados tras swaps
  const uniq = chosen.filter((e, i) => chosen.findIndex((c) => c.id === e.id) === i)
  nEx = uniq.length
  sets = clamp(Math.round(n / nEx), 1, 4)

  const mk = (e: Exercise, set: number, last: boolean): Step => {
    const rr = last ? 8 : rest
    if (e.mode === 'time') {
      const secs = clamp(Math.round((e.type === 'core' ? 18 + lvlMain * 6 : isStrength ? 22 + lvlMain * 6 : work) * (e.type === 'core' || isStrength ? mult : 1)), 15, 75)
      return { exId: e.id, mode: 'time', secs, phase: 'main', set, sets, rest: rr }
    }
    const rp = e.type === 'core' ? clamp(reps + 2, 8, 24) : reps
    return { exId: e.id, mode: 'reps', reps: rp, secs: Math.round(rp * 3.2), phase: 'main', set, sets, rest: rr }
  }
  const main: Step[] = []
  for (let st = 1; st <= sets; st++) uniq.forEach((e, i) => main.push(mk(e, st, st === sets && i === uniq.length - 1)))

  // recorte si nos pasamos
  const total = () => [...warm, ...main, ...cool].reduce((a, b) => a + b.secs + b.rest, 0)
  while (main.length > 2 && total() > M * 60 * 1.12) main.pop()
  main[main.length - 1].rest = 8

  const steps = [...warm, ...main, ...cool]
  const minutes = Math.max(3, Math.round(total() / 60))
  const titles: Record<string, string> = { inf: 'Fuerza · Piernas y glúteos', emp: 'Fuerza · Tren superior', cardio: 'Cardio por intervalos', core: 'Core y estabilidad' }
  const title = isStrength ? (fIdx % 2 === 0 ? titles.inf : titles.emp) : kind === 'cardio' ? (p.neighbors ? 'Cardio silencioso' : titles.cardio) : titles.core
  return {
    kind, title, minutes, steps, why,
    subtitle: `${sets} ${sets === 1 ? 'ronda' : 'rondas'} · ${uniq.length} ejercicios`,
    pathIndex: opts.kind ? null : k,
    exercises: [...new Set(steps.map((x) => x.exId))],
    gentle,
  }
}

function buildMobility(s: AppState, ctx: Ctx, kind: 'movilidad' | 'pausa', k: number, examDay = false): Session {
  const list = kind === 'pausa' ? PAUSA : MOVI
  const n = kind === 'pausa' ? 8 : 10
  const secs = kind === 'pausa' ? 40 : 45
  const ids = pickMobility(list, ctx, n)
  // si hay molestias, mezclamos para que no falte variedad
  const steps: Step[] = ids.map((id, i) => timeStep(id, secs, 'main', i === ids.length - 1 ? 5 : 5))
  const minutes = Math.max(3, Math.round(steps.reduce((a, b) => a + b.secs + b.rest, 0) / 60))
  const sp = ctx.p.severePain
  return {
    kind,
    title: kind === 'pausa' ? 'Pausa activa' : sp ? 'Movilidad suave' : 'Movilidad y descanso activo',
    subtitle: kind === 'pausa' ? 'Cuello, espalda y hombros' : 'Estiramientos sin impacto',
    minutes, steps, pathIndex: null, exercises: ids,
    why: kind === 'pausa' ? [examDay ? 'Día de examen o víspera: cabeza fría, cuerpo suelto.' : 'Un respiro para cuello, espalda y hombros.'] : sp ? ['Solo movilidad suave mientras tengas dolor o lesión.'] : [],
    examDay,
  }
}

/** Qué toca hoy */
export interface TodayPlan {
  mode: 'train' | 'pausa' | 'rest' | 'done'
  session: Session
  next: Session // sesión del camino (por si quiere entrenar igualmente)
  k: number
  doneToday: boolean
}
export function todayPlan(s: AppState, today = dateKey()): TodayPlan {
  const p = s.profile!
  const k = completedCount(s)
  const exam = examInfo(s, today)
  const doneToday = s.logs.some((l) => l.date === today)
  const countedToday = s.logs.some((l) => l.date === today && l.counted)
  const next = buildSession(s, k, { today })
  if (p.severePain) return { mode: doneToday ? 'done' : 'train', session: buildSession(s, k, { today }), next, k, doneToday }
  if (exam.pausa) {
    const pa = buildSession(s, k, { kind: 'pausa', today })
    return { mode: 'pausa', session: pa, next, k, doneToday }
  }
  const isTrainDay = trainingDays(p).includes(weekdayIdx(today))
  if (countedToday) return { mode: 'done', session: next, next, k, doneToday }
  if (isTrainDay) return { mode: 'train', session: next, next, k, doneToday }
  return { mode: 'rest', session: buildSession(s, k, { kind: 'movilidad', today }), next, k, doneToday }
}

/* ───────────── Adaptación ───────────── */
export function applyEffort(d: AppState, effort: 'facil' | 'ok' | 'duro'): string {
  if (effort === 'facil') {
    d.easyStreak += 1
    if (d.easyStreak >= 2) {
      d.easyStreak = 0
      if (d.mult >= 1.25 && d.lvlAdj < 2) { d.mult = 1; d.lvlAdj += 1; return 'Dos sesiones fáciles seguidas: subimos de nivel con ejercicios más exigentes.' }
      d.mult = Math.min(1.4, +(d.mult + 0.15).toFixed(2))
      return 'Dos sesiones fáciles seguidas: subimos la carga un poco.'
    }
    return 'Anotado: si la siguiente también es fácil, subiremos la carga.'
  }
  d.easyStreak = 0
  if (effort === 'duro') {
    if (d.mult <= 0.85 && d.lvlAdj > -2) { d.mult = 1; d.lvlAdj -= 1; return 'Te costó de más: bajamos al ejercicio anterior (regresión).' }
    d.mult = Math.max(0.7, +(d.mult - 0.15).toFixed(2))
    return 'Te costó de más: bajamos la carga para la próxima.'
  }
  return 'Carga adecuada. Seguimos así.'
}

export function testDiff(prev: TestResult | undefined, cur: TestResult): { label: string; from: number; to: number; unit: string }[] {
  if (!prev) return []
  return [
    { label: cur.knees ? 'Flexiones (rodillas)' : 'Flexiones', from: prev.pushups, to: cur.pushups, unit: '' },
    { label: 'Sentadillas en 1 min', from: prev.squats, to: cur.squats, unit: '' },
    { label: 'Plancha', from: prev.plank, to: cur.plank, unit: ' s' },
  ]
}
export const testDue = (s: AppState, today = dateKey()) => {
  const last = s.tests[s.tests.length - 1]
  return !!last && diffDays(last.date, today) >= 14
}
export { weekStart }
