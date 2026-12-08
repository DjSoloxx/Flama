import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Pause, Play, Repeat2, SkipForward, TriangleAlert, X } from 'lucide-react'
import type { LogEx, Session, Step } from '../lib/types'
import { BY_ID } from '../data/exercises'
import { useStore } from '../lib/store'
import { beep, speak, stopSpeech, unlockAudio } from '../lib/audio'
import { finishSession, substitute } from '../lib/actions'
import { Btn, Ring, Toast, useToast } from '../components/ui'
import { ExerciseAnim } from '../components/ExerciseAnim'
import { ExerciseSheet, dose } from '../components/ExerciseList'

const NUM = ['', 'uno', 'dos', 'tres']
const PHASE = { warm: 'Calentamiento', main: 'Bloque principal', cool: 'Vuelta a la calma' }

export default function SessionScreen() {
  const loc = useLocation()
  const initial = (loc.state as { session?: Session } | null)?.session
  if (!initial) return <Navigate to="/" replace />
  return <Runner initial={initial} />
}

function Runner({ initial }: { initial: Session }) {
  const nav = useNavigate()
  const settings = useStore().settings
  const [sess, setSess] = useState(initial)
  const steps = sess.steps
  const [started, setStarted] = useState(false)
  const [idx, setIdx] = useState(0)
  const [mode, setMode] = useState<'rest' | 'work'>('rest')
  const [remain, setRemain] = useState(5)
  const [paused, setPaused] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [toast, setToast] = useToast()
  const [detail, setDetail] = useState<string | null>(null)
  const done = useRef<LogEx[]>([])
  const active = useRef(0)
  const lastSec = useRef(-1)
  const first = useRef(true)
  const step: Step = steps[idx]
  const ex = BY_ID[step.exId]

  const finish = useCallback(() => {
    stopSpeech()
    if (!done.current.length) { nav('/', { replace: true }); return }
    const id = finishSession(sess, done.current, active.current)
    nav(`/resumen/${id}`, { replace: true })
  }, [sess, nav])

  // Wake Lock
  useEffect(() => {
    if (!started) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let lock: any
    const req = async () => { try { lock = await (navigator as any).wakeLock?.request('screen') } catch { /* no disponible */ } }
    req()
    const vis = () => document.visibilityState === 'visible' && req()
    document.addEventListener('visibilitychange', vis)
    return () => { document.removeEventListener('visibilitychange', vis); lock?.release?.() }
  }, [started])

  const startRest = useCallback((i: number) => {
    setIdx(i + 1); setMode('rest'); setRemain(Math.max(3, steps[i].rest)); lastSec.current = -1
  }, [steps])
  const endWork = useCallback((completed: boolean) => {
    if (completed) done.current.push({ id: step.exId, reps: step.reps, secs: step.secs })
    if (idx >= steps.length - 1) { finish(); return }
    startRest(idx)
  }, [idx, step, steps.length, startRest, finish])
  const endRest = useCallback(() => {
    setMode('work'); setRemain(steps[idx].secs); lastSec.current = -1
    if (settings.sound) beep(1175, 160)
  }, [idx, steps, settings.sound])

  // Reloj
  useEffect(() => {
    if (!started || paused || confirm) return
    let last = performance.now()
    const t = setInterval(() => {
      const now = performance.now(); const dt = (now - last) / 1000; last = now
      active.current += dt
      if (mode === 'work' && step.mode === 'reps') return
      setRemain((r) => r - dt)
    }, 100)
    return () => clearInterval(t)
  }, [started, paused, confirm, mode, step.mode])

  // Fin de cuenta y avisos 3-2-1
  useEffect(() => {
    if (!started || (mode === 'work' && step.mode === 'reps')) return
    const sec = Math.ceil(remain)
    if (sec !== lastSec.current && sec >= 1 && sec <= 3) {
      lastSec.current = sec
      if (settings.sound) beep(sec === 1 ? 1046 : 880, 110)
      if (settings.voice) speak(NUM[sec])
    }
    if (remain <= 0) { if (mode === 'rest') endRest(); else endWork(true) }
  }, [remain, started, mode, step.mode, settings.sound, settings.voice, endRest, endWork])

  // Aviso del siguiente ejercicio
  useEffect(() => {
    if (!started || mode !== 'rest') return
    if (settings.voice) speak(`${first.current ? 'Prepárate. ' : ''}Siguiente: ${BY_ID[steps[idx].exId].name}`)
    first.current = false
  }, [started, mode, idx]) // eslint-disable-line react-hooks/exhaustive-deps

  const swap = (m: 'cambiar' | 'molesta') => {
    const old = step.exId
    const alt = substitute(old, m, sess.exercises)
    if (!alt) { setToast('No hay una alternativa equivalente disponible.'); return }
    const a = BY_ID[alt]
    setSess((cur) => ({
      ...cur,
      exercises: [...new Set(cur.steps.map((s) => (s.exId === old ? alt : s.exId)))],
      steps: cur.steps.map((s, j): Step => {
        if (j < idx || s.exId !== old) return s
        if (a.mode === s.mode) return { ...s, exId: alt }
        return a.mode === 'time' ? { ...s, exId: alt, mode: 'time', secs: 30, reps: undefined } : { ...s, exId: alt, mode: 'reps', reps: 10, secs: 32 }
      }),
    }))
    if (mode === 'work' && a.mode !== step.mode) setRemain(a.mode === 'time' ? 30 : 0)
    setToast(`${m === 'molesta' ? 'Lo apartamos' : 'Cambiado'}: ahora ${a.name}. Lo recordaremos.`)
  }

  const nTotal = steps.length
  const prog = mode === 'work' && step.mode === 'time' ? (idx + 1 - Math.max(0, remain) / step.secs) / nTotal : idx / nTotal
  const nextOf = mode === 'rest' ? step : null

  if (!started) {
    const names = [...new Set(steps.filter((s) => s.phase === 'main').map((s) => s.exId))]
    return (
      <div className="fixed inset-0 bg-black text-[#F8FAFC] flex flex-col px-5 pt-safe pb-safe">
        <button onClick={() => nav(-1)} className="w-10 h-10 -ml-2 grid place-items-center"><X size={24} strokeWidth={1.5} /></button>
        <div className="flex-1 overflow-auto max-w-md mx-auto w-full pt-4">
          <div className="text-[11px] tracking-[0.12em] uppercase text-[#8B95A7] font-semibold">{sess.minutes} min · {names.length} ejercicios</div>
          <h1 className="display text-[36px] leading-[1.05] mt-2">{sess.title}</h1>
          <p className="text-[#8B95A7] mt-2">{sess.subtitle} · toca un ejercicio para ver cómo se hace</p>
          <div className="mt-6 space-y-2">
            {steps.filter((s, i, a) => a.findIndex((x) => x.exId === s.exId && x.phase === s.phase) === i).map((s, i) => (
              <button key={i} onClick={() => setDetail(s.exId)} className="w-full flex items-center gap-3 py-2 border-b border-white/5 text-left">
                <div className="rounded-xl shrink-0 grid place-items-center overflow-hidden" style={{ background: 'rgba(255,255,255,.05)', width: 84, height: 56 }}><ExerciseAnim anim={BY_ID[s.exId].anim} size={92} /></div>
                <div className="flex-1"><div className="text-[15px] font-medium">{BY_ID[s.exId].name}</div><div className="text-[12.5px] text-[#8B95A7] tnum">{PHASE[s.phase]} · {dose(s)}</div></div>
              </button>
            ))}
          </div>
          {sess.why.map((w, i) => <p key={i} className="text-[13px] text-[#8B95A7] mt-4">{w}</p>)}
        </div>
        <div className="max-w-md mx-auto w-full pt-3"><Btn onClick={() => { unlockAudio(); setStarted(true) }}>Empezar</Btn></div>
        <ExerciseSheet id={detail} onClose={() => setDetail(null)} onOpen={setDetail} />
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black text-[#F8FAFC] flex flex-col select-none">
      <div className="px-5 pt-safe">
        <div className="h-[3px] rounded-full bg-white/10 overflow-hidden"><motion.div className="h-full bg-blue" animate={{ width: `${prog * 100}%` }} transition={{ duration: 0.3 }} /></div>
        <div className="flex items-center justify-between h-12 mt-1">
          <button onClick={() => { setPaused(true); setConfirm(true) }} className="w-10 h-10 -ml-2 grid place-items-center"><X size={24} strokeWidth={1.5} /></button>
          <div className="text-[11px] tracking-[0.12em] uppercase text-[#8B95A7] font-semibold">
            {mode === 'rest' ? 'Descanso' : PHASE[step.phase]}{step.phase === 'main' && mode === 'work' && step.sets ? ` · Serie ${step.set}/${step.sets}` : ''}
          </div>
          <button onClick={() => setPaused((p) => !p)} className="w-10 h-10 -mr-2 grid place-items-center">{paused ? <Play size={22} strokeWidth={1.5} /> : <Pause size={22} strokeWidth={1.5} />}</button>
        </div>
      </div>

      <div className="flex-1 overflow-auto px-5">
        <AnimatePresence mode="wait">
          {mode === 'work' ? (
            <motion.div key={`w${idx}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-md mx-auto flex flex-col items-center text-center pt-2">
              <h1 className="display text-[34px] leading-[1.05]">{ex.name}</h1>
              <div className="mt-3"><ExerciseAnim anim={ex.anim} size={250} /></div>
              {step.mode === 'time' ? (
                <div className="mt-2"><Ring size={150} stroke={8} progress={Math.max(0, remain) / step.secs} color="#38BDF8" track="rgba(255,255,255,.08)">
                  <div className="display text-[56px] leading-none tnum">{Math.max(0, Math.ceil(remain))}</div>
                </Ring></div>
              ) : (
                <div className="mt-3"><div className="display text-[96px] leading-none tnum">{step.reps}</div><div className="text-[#8B95A7] text-[14px]">repeticiones</div></div>
              )}
              <ul className="mt-5 text-left space-y-1.5 text-[14px] text-[#8B95A7] leading-snug">
                {ex.tech.map((t, i) => <li key={i} className="flex gap-2"><span className="text-skyt mt-[7px] w-1 h-1 rounded-full bg-sky shrink-0" />{t}</li>)}
              </ul>
            </motion.div>
          ) : (
            <motion.div key={`r${idx}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-md mx-auto flex flex-col items-center text-center pt-6">
              <Ring size={190} stroke={8} progress={Math.max(0, remain) / Math.max(3, idx === 0 ? 5 : steps[idx - 1].rest + (remain > steps[idx - 1].rest ? 15 : 0))} color="#2563EB" track="rgba(255,255,255,.08)">
                <div><div className="display text-[72px] leading-none tnum">{Math.max(0, Math.ceil(remain))}</div><div className="text-[#8B95A7] text-xs mt-1">{idx === 0 ? 'prepárate' : 'descanso'}</div></div>
              </Ring>
              <button onClick={() => setRemain((r) => r + 15)} className="mt-4 h-10 px-5 rounded-full bg-white/8 text-[14px] font-semibold" style={{ background: 'rgba(255,255,255,.08)' }}>+15 s</button>
              {nextOf && (
                <div className="mt-6 w-full rounded-2xl p-4 text-left" style={{ background: 'rgba(255,255,255,.05)' }}>
                  <div className="text-[11px] tracking-[0.12em] uppercase text-[#8B95A7] font-semibold">Siguiente</div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1"><div className="display text-[24px] mt-1 leading-tight">{BY_ID[nextOf.exId].name}</div><div className="text-[#8B95A7] text-[14px] mt-0.5 tnum">{nextOf.mode === 'reps' ? `${nextOf.reps} repeticiones` : `${nextOf.secs} segundos`}</div></div>
                    <ExerciseAnim anim={BY_ID[nextOf.exId].anim} size={120} />
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="px-5 pb-safe pt-3">
        <div className="max-w-md mx-auto">
          <div className="flex justify-center gap-6 mb-3 text-[13px] text-[#8B95A7]">
            {step.phase === 'main' && (<>
              <button onClick={() => swap('cambiar')} className="flex items-center gap-1.5 py-1.5"><Repeat2 size={16} strokeWidth={1.5} />Cambiar</button>
              <button onClick={() => swap('molesta')} className="flex items-center gap-1.5 py-1.5"><TriangleAlert size={16} strokeWidth={1.5} />Me molesta</button>
            </>)}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => (mode === 'rest' ? endRest() : endWork(false))} className="h-14 w-14 rounded-2xl grid place-items-center shrink-0" style={{ background: 'rgba(255,255,255,.08)' }} aria-label="Saltar"><SkipForward size={22} strokeWidth={1.5} /></button>
            {mode === 'work' && step.mode === 'reps' ? <Btn onClick={() => endWork(true)}>Hecho</Btn> : mode === 'rest' ? <Btn variant="blue" onClick={endRest}>Saltar descanso</Btn> : <Btn variant="blue" onClick={() => setPaused((p) => !p)}>{paused ? 'Reanudar' : 'Pausar'}</Btn>}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {paused && !confirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/80 backdrop-blur grid place-items-center z-10" onClick={() => setPaused(false)}>
            <div className="text-center"><Pause size={44} strokeWidth={1.3} className="mx-auto" /><div className="display text-3xl mt-4">En pausa</div><div className="text-[#8B95A7] mt-2">Toca para continuar</div></div>
          </motion.div>
        )}
        {confirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/85 z-20 flex items-end">
            <div className="w-full max-w-md mx-auto p-5 pb-safe space-y-3">
              <h3 className="display text-2xl mb-1">¿Salir de la sesión?</h3>
              <Btn onClick={() => { setConfirm(false); setPaused(false) }}>Seguir entrenando</Btn>
              {done.current.length > 0 && <Btn variant="secondary" onClick={finish}>Terminar y guardar</Btn>}
              <Btn variant="danger" onClick={() => { stopSpeech(); nav('/', { replace: true }) }}>Descartar sesión</Btn>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <Toast msg={toast} />
    </div>
  )
}
