import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ClipboardCheck, Clock, Droplet, GraduationCap, Shield, Timer } from 'lucide-react'
import { useStore, setState } from '../lib/store'
import { addDays, dateKey, fmtShort, diffDays, hourES, weekStart, DAY_LETTERS } from '../lib/dates'
import { KIND_LABEL, examInfo, testDue, todayPlan } from '../lib/engine'
import { buildSession } from '../lib/engine'
import { currentStreak, greeting, levelInfo, streakActiveToday, totalXp, xpOn } from '../lib/game'
import { BY_ID } from '../data/exercises'
import { Btn, CountUp, Flame, Ring, Sheet, Toggle } from '../components/ui'
import { ExerciseList } from '../components/ExerciseList'
import { useState } from 'react'
import { InstallHint } from '../components/InstallHint'
import type { Session } from '../lib/types'

export default function Today() {
  const s = useStore()
  const nav = useNavigate()
  const p = s.profile!
  const today = dateKey()
  const tp = useMemo(() => todayPlan(s, today), [s, today])
  const exam = examInfo(s, today)
  const xp = xpOn(s, today)
  const goal = s.settings.dailyGoal
  const streak = currentStreak(s, today)
  const lvl = levelInfo(totalXp(s))
  const doneDays = new Set(s.logs.map((l) => l.date))
  const ws = weekStart(today)
  const water = s.water[today] ?? 0
  const start = (sess: Session) => nav('/sesion', { state: { session: sess } })
  const five = () => start(buildSession(s, tp.k, { minutes: 5, today }))
  const sess = tp.session
  const mainEx = sess.exercises.filter((id, i, a) => a.indexOf(id) === i && sess.steps.some((st) => st.exId === id && st.phase === 'main')).slice(0, 4)
  const due = testDue(s, today)
  const [list, setList] = useState(false)

  const label = tp.mode === 'pausa' ? (exam.isDay ? 'Hoy es tu examen' : 'Mañana es tu examen') : tp.mode === 'done' ? 'Hecho por hoy' : tp.mode === 'rest' ? 'Día de descanso activo' : 'Sesión de hoy'

  return (
    <div>
      <div className="pt-safe pb-4">
        <div className="eyebrow mb-1.5">{fmtShort(today)} · {lvl.name}</div>
        <h1 className="display text-[32px] leading-[1.05]">{greeting(hourES())}, {p.name}</h1>
      </div>
      <InstallHint />
      {s.streak.lostNote && <div className="card2 px-4 py-3 mb-4 text-[13px] text-mut">{s.streak.lostNote}</div>}

      {/* Racha + anillo */}
      <div className="card p-5 flex items-center justify-between">
        <div>
          <div className="eyebrow mb-2">Racha</div>
          <div className="flex items-end gap-2">
            <Flame size={56} lit={streak > 0} glow={streakActiveToday(s, today)} />
            <div className="display text-[64px] leading-[0.85] tnum"><CountUp value={streak} /></div>
          </div>
          <div className="text-mut text-[13px] mt-3 flex items-center gap-2">
            {streakActiveToday(s, today) ? 'Racha asegurada hoy' : streak > 0 ? 'Entrena hoy para mantenerla' : 'Empieza hoy tu racha'}
            {s.streak.freezes > 0 && <span className="inline-flex items-center gap-1 text-skyt"><Shield size={13} strokeWidth={1.7} />{s.streak.freezes}</span>}
          </div>
        </div>
        <Ring size={112} stroke={9} progress={xp / goal} color={xp >= goal ? '#FFC300' : '#2563EB'}>
          <div className="text-center"><div className="display text-[26px] leading-none tnum"><CountUp value={xp} /></div><div className="text-mut text-[11px] mt-1 tnum">/ {goal} XP</div></div>
        </Ring>
      </div>

      {/* Semana */}
      <div className="flex justify-between mt-4 px-1">
        {DAY_LETTERS.map((l, i) => {
          const d = addDays(ws, i)
          const done = doneDays.has(d)
          const isT = d === today
          return (
            <div key={l} className="flex flex-col items-center gap-2">
              <span className={`text-[11px] font-medium ${isT ? 'text-tx' : 'text-mut'}`}>{l}</span>
              <div className={`w-9 h-9 rounded-full grid place-items-center border ${done ? 'bg-gold border-gold' : isT ? 'border-blue' : 'border-line bg-s1'}`}>
                {done ? <Check size={16} strokeWidth={2.5} color="#05070D" /> : <span className={`text-[12px] tnum ${isT ? 'text-tx' : 'text-mut'}`}>{d.slice(8)}</span>}
              </div>
            </div>
          )
        })}
      </div>

      {/* Sesión del día */}
      <div className="card p-5 mt-5">
        <div className="flex items-center justify-between">
          <span className="eyebrow">{label}</span>
          <span className="text-[12px] font-semibold px-2.5 py-1 rounded-full bg-blue/15 text-skyt">{KIND_LABEL[sess.kind]}</span>
        </div>
        {tp.mode === 'done' ? (
          <>
            <h2 className="display text-[26px] mt-3 leading-tight">Sesión completada</h2>
            <p className="text-mut text-[14px] mt-1.5">Bien hecho. Descansa, hidrátate y deja que el cuerpo haga su parte. ¿Más? Hay sesión extra.</p>
            <div className="mt-5 space-y-2.5"><Btn variant="secondary" onClick={() => start(tp.next)}>Sesión extra · {tp.next.minutes} min</Btn></div>
          </>
        ) : (
          <>
            <h2 className="display text-[26px] mt-3 leading-tight">{sess.title}</h2>
            <p className="text-mut text-[14px] mt-1.5">{sess.subtitle}</p>
            <div className="flex gap-5 mt-4 text-[14px]">
              <span className="flex items-center gap-1.5"><Clock size={16} strokeWidth={1.5} className="text-skyt" />{sess.minutes} min</span>
              <span className="flex items-center gap-1.5"><Timer size={16} strokeWidth={1.5} className="text-skyt" />{sess.exercises.length} ejercicios</span>
            </div>
            <div className="mt-4 space-y-1.5">
              {mainEx.map((id) => <div key={id} className="text-[14px] text-mut flex items-center gap-2"><span className="w-1 h-1 rounded-full bg-skyt" />{BY_ID[id].name}</div>)}
            </div>
            <button onClick={() => setList(true)} className="mt-3 text-skyt text-[14px] font-semibold">Ver los {sess.exercises.length} ejercicios con imágenes →</button>
            {sess.why.length > 0 && <p className="text-[12.5px] text-mut mt-4 leading-snug">{sess.why[0]}</p>}
            <div className="mt-5 space-y-2.5">
              <Btn onClick={() => start(sess)}>{tp.mode === 'pausa' ? 'Empezar pausa activa' : 'Empezar sesión'}</Btn>
              {tp.mode === 'rest' && <Btn variant="secondary" onClick={() => start(tp.next)}>Entrenar igualmente</Btn>}
              {!p.severePain && <Btn variant="secondary" onClick={five}>Tengo 5 minutos</Btn>}
            </div>
          </>
        )}
      </div>

      {/* Modo exámenes */}
      <div className="card p-4 mt-4 flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-s2 grid place-items-center shrink-0"><GraduationCap size={21} strokeWidth={1.5} className="text-skyt" /></div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[15px]">Modo exámenes</div>
          <div className="text-mut text-[12.5px] leading-snug">{exam.next ? `Próximo examen: ${fmtShort(exam.next)} · ${diffDays(today, exam.next) === 0 ? 'hoy' : `en ${diffDays(today, exam.next)} días`}` : 'Pausa activa el día del examen y la víspera'}</div>
        </div>
        <Toggle on={s.examMode} onChange={(v) => setState((d) => { d.examMode = v })} />
      </div>

      {due && (
        <button onClick={() => nav('/test')} className="card p-4 mt-4 flex items-center gap-4 w-full text-left">
          <div className="w-10 h-10 rounded-xl bg-blue/15 grid place-items-center shrink-0"><ClipboardCheck size={21} strokeWidth={1.5} className="text-skyt" /></div>
          <div className="flex-1"><div className="font-semibold text-[15px]">Toca repetir el test</div><div className="text-mut text-[12.5px]">Han pasado 2 semanas. Veamos cuánto has mejorado.</div></div>
        </button>
      )}

      {/* Agua */}
      <div className="card p-4 mt-4">
        <div className="flex items-center justify-between mb-3"><span className="font-semibold text-[15px]">Agua</span><span className="text-mut text-[13px] tnum">{water} / 8 vasos</span></div>
        <div className="flex justify-between">
          {Array.from({ length: 8 }).map((_, i) => (
            <button key={i} onClick={() => setState((d) => { d.water[today] = water === i + 1 ? i : i + 1 })} className="w-9 h-9 grid place-items-center" aria-label={`Vaso ${i + 1}`}>
              <Droplet size={22} strokeWidth={1.5} className={i < water ? 'text-sky fill-sky/30' : 'text-mut'} />
            </button>
          ))}
        </div>
      </div>
      <Sheet open={list} onClose={() => setList(false)} title={sess.title}>
        <p className="text-mut text-[14px] mb-4">{sess.minutes} min · {sess.subtitle}. Toca un ejercicio para ver cómo se hace.</p>
        <ExerciseList steps={sess.steps} />
      </Sheet>
    </div>
  )
}
