import { useSyncExternalStore } from 'react'
import type { AppState } from './types'
import { dateKey } from './dates'

const KEY = 'flama:v1'

export const defaultState = (): AppState => ({
  createdAt: dateKey(),
  logs: [],
  weights: [],
  settings: { sound: true, voice: true, theme: 'dark', dailyGoal: 60 },
  exams: [],
  examMode: true,
  swaps: {},
  banned: [],
  mult: 1,
  lvlAdj: 0,
  streak: { count: 0, best: 0, lastDate: null, freezes: 0, frozenDates: [] },
  unlocked: {},
  claimed: {},
  bonusXp: [],
  league: { div: 0, weekKey: '' },
  water: {},
  tests: [],
  hintSeen: false,
  easyStreak: 0,
})

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...defaultState(), ...JSON.parse(raw) }
  } catch { /* ignore */ }
  return defaultState()
}

let state: AppState = load()
const listeners = new Set<() => void>()

export const getState = () => state
export function setState(fn: (s: AppState) => AppState | void) {
  const draft = structuredClone(state)
  const next = fn(draft) ?? draft
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* cuota */ }
  listeners.forEach((l) => l())
}
export function replaceState(next: AppState) {
  state = { ...defaultState(), ...next }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  listeners.forEach((l) => l())
}
export function useStore(): AppState {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, getState)
}
