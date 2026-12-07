import { BY_ID } from '../data/exercises'
import type { LogEx, Profile, Session, TestResult } from './types'
import { dateKey, hourES } from './dates'
import { evaluateAchievements, reconcileLeague, reconcileStreak, registerActivity, sessionXp } from './game'
import { applyEffort, findAlternative } from './engine'
import { getState, setState } from './store'

/** Se llama al abrir la app: cierra rachas y ligas pendientes */
export function bootstrap() {
  if (!getState().profile) return
  setState((d) => { reconcileStreak(d); reconcileLeague(d) })
}

export function finishSession(sess: Session, done: LogEx[], activeSecs: number): string {
  const id = `${Date.now()}`
  setState((d) => {
    const today = dateKey()
    reconcileStreak(d, today)
    const minutes = Math.max(1, Math.round(activeSecs / 60))
    const xp = sessionXp(sess.kind, minutes)
    const log = {
      id, date: today, ts: Date.now(), hour: hourES(), kind: sess.kind, title: sess.title, minutes, xp,
      exercises: done, counted: sess.pathIndex !== null && sess.kind !== 'pausa' && sess.kind !== 'movilidad',
      newAch: [] as string[], streakAfter: 0, examDay: sess.examDay,
    }
    d.logs.push(log)
    const freeze = registerActivity(d, today)
    log.streakAfter = d.streak.count
    log.newAch = evaluateAchievements(d, today, log)
    if (freeze) log.newAch.push('freeze')
  })
  return id
}

export function rateEffort(id: string, effort: 'facil' | 'ok' | 'duro'): string {
  let note = ''
  setState((d) => {
    const l = d.logs.find((x) => x.id === id)
    if (!l || l.effort) return
    l.effort = effort
    note = applyEffort(d, effort)
  })
  return note
}

export function substitute(exId: string, mode: 'cambiar' | 'molesta', avoid: string[]): string | undefined {
  const alt = findAlternative(exId, mode, getState(), avoid)
  if (!alt) return undefined
  setState((d) => {
    d.swaps[exId] = alt
    if (mode === 'molesta' && !d.banned.includes(exId)) d.banned.push(exId)
  })
  return alt
}

export function saveProfile(p: Profile, exams: string[], reset: boolean) {
  setState((d) => {
    d.profile = p
    d.exams = exams
    d.mult = 1; d.lvlAdj = 0; d.easyStreak = 0
    if (reset) { d.swaps = {} }
    if (p.weight) d.weights.push({ date: dateKey(), kg: p.weight })
    d.tests.push(p.test)
    d.league.weekKey = d.league.weekKey || ''
  })
  setState((d) => reconcileLeague(d))
}

export function saveTest(t: TestResult) {
  setState((d) => {
    d.tests.push(t)
    if (d.profile) d.profile.test = t
    d.mult = 1; d.lvlAdj = 0; d.easyStreak = 0
  })
}

export const exName = (id: string) => BY_ID[id]?.name ?? id
