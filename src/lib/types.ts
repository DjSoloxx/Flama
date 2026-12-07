export type Zone = 'rodillas' | 'espalda' | 'hombros' | 'munecas' | 'tobillos'
export type Equip = 'silla' | 'mochila' | 'botellas' | 'toalla' | 'esterilla' | 'escalon' | 'mancuernas'
export type ExType = 'cardio' | 'fuerza' | 'core' | 'movilidad'
export type Pat = 'inf' | 'emp' | 'tir' | 'core' | 'card' | 'mov'
export type Goal = 'perder' | 'tonificar' | 'resistencia' | 'energia'
export type Pref = 'cardio' | 'fuerza' | 'mixto'
export type Activity = 'sedentario' | 'algo' | 'aveces' | 'regular'
export type SessionKind = 'fuerza' | 'cardio' | 'core' | 'movilidad' | 'pausa'

export interface Exercise {
  id: string
  name: string
  tech: string[]
  muscle: string
  type: ExType
  level: number
  impact: 'bajo' | 'medio' | 'alto'
  noise: 1 | 2 | 3
  equip: Equip[]
  zones: Zone[]
  reg?: string
  prog?: string
  anim: string
  mode: 'reps' | 'time'
  fam: string
  pat: Pat
  prop?: 'chair' | 'wall' | 'step' | 'bag'
}

export interface TestResult {
  date: string
  pushups: number
  knees: boolean
  squats: number
  plank: number
}

export interface Profile {
  name: string
  goal: Goal
  age?: number
  sex?: 'h' | 'm' | 'o'
  height?: number
  weight?: number
  targetWeight?: number
  activity: Activity
  test: TestResult
  issues: Zone[]
  severePain: boolean
  space: 'poco' | 'medio' | 'mucho'
  neighbors: boolean
  equipment: Equip[]
  minutes: number
  days: number
  hour: string
  dislikes: string[]
  pref: Pref
}

export interface LogEx { id: string; reps?: number; secs: number }
export interface SessionLog {
  id: string
  date: string
  ts: number
  hour: number
  kind: SessionKind
  title: string
  minutes: number
  xp: number
  effort?: 'facil' | 'ok' | 'duro'
  exercises: LogEx[]
  counted: boolean // avanza el camino
  newAch: string[]
  streakAfter: number
  examDay?: boolean
}

export interface Settings {
  sound: boolean
  voice: boolean
  theme: 'dark' | 'light'
  dailyGoal: number
}

export interface Streak {
  count: number
  best: number
  lastDate: string | null
  freezes: number
  frozenDates: string[]
  lostNote?: string
}

export interface League {
  div: number
  weekKey: string
  note?: string
}

export interface AppState {
  profile?: Profile
  createdAt: string
  logs: SessionLog[]
  weights: { date: string; kg: number }[]
  settings: Settings
  exams: string[]
  examMode: boolean
  swaps: Record<string, string>
  banned: string[]
  mult: number
  lvlAdj: number
  streak: Streak
  unlocked: Record<string, string>
  claimed: Record<string, boolean>
  bonusXp: { date: string; xp: number }[]
  league: League
  water: Record<string, number>
  tests: TestResult[]
  hintSeen: boolean
  easyStreak: number
  lastGreeting?: string
}

export interface Step {
  exId: string
  mode: 'reps' | 'time'
  reps?: number
  secs: number
  phase: 'warm' | 'main' | 'cool'
  set?: number
  sets?: number
  rest: number
}

export interface Session {
  kind: SessionKind
  title: string
  subtitle: string
  minutes: number
  steps: Step[]
  why: string[]
  pathIndex: number | null
  exercises: string[]
  examDay?: boolean
  gentle?: boolean
}
