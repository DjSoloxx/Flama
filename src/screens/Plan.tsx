import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ClipboardCheck, Dumbbell, HeartPulse, Info, Target } from 'lucide-react'
import { useStore } from '../lib/store'
import { DAY_LETTERS, DAY_NAMES, addDays, dateKey, diffDays, fmtShort, weekStart, weekdayIdx } from '../lib/dates'
import { KIND_LABEL, buildSession, completedCount, kindAt, planReasons, testDue, trainingDays, weightPlan } from '../lib/engine'
import { Btn, Header, Sheet } from '../components/ui'
import { BY_ID } from '../data/exercises'
import type { Session, SessionKind } from '../lib/types'

const KIcon = ({ k, size = 22 }: { k: SessionKind; size?: number }) => (k === 'cardio' ? <HeartPulse size={size} strokeWidth={1.5} /> : k === 'core' ? <Target size={size} strokeWidth={1.5} /> : <Dumbbell size={size} strokeWidth={1.5} />)
const OFFSETS = [0, 0, 0, 0]

export default function Plan() {
  const s = useStore()
  const nav = useNavigate()
  const p = s.profile!
  const today = dateKey()
  const k = completedCount(s)
  const B = p.days * 2
  const curBlock = Math.floor(k / B)
  const firstBlock = Math.max(0, curBlock - 1)
  const [sheet, setSheet] = useState<{ sess: Session; k: number; current: boolean } | null>(null)
  const [testInfo, setTestInfo] = useState(false)
  const countedLogs = useMemo(() => s.logs.filter((l) => l.counted), [s.logs])
  const wp = weightPlan(p)
  const tdays = trainingDays(p)
  const ws = weekStart(today)
  const doneDays = new Set(s.logs.map((l) => l.date))

  // tipos previstos para el resto de la semana
  let upcoming = 0
  const week = DAY_LETTERS.map((_, i) => {
    const d = addDays(ws, i)
    const train = tdays.includes(i)
    let kind: SessionKind | null = null
    if (train && d >= today && !(d === today && doneDays.has(d))) { kind = kindAt(p, k + upcoming); upcoming++ }
    return { d, train, done: doneDays.has(d), kind, isToday: d === today, exam: s.exams.includes(d) }
  })

  const lastTest = s.tests[s.tests.length - 1]
  const dueIn = lastTest ? Math.max(0, 14 - diffDays(lastTest.date, today)) : 0

  const blocks = []
  for (let b = firstBlock; b <= curBlock + 1; b++) blocks.push(b)
  const open = (kk: number) => setSheet({ sess: buildSession(s, kk), k: kk, current: kk === k })

  return (
    <div>
      <Header title="Plan" sub={`${p.days} días por semana · ${p.minutes} min`} />

      <div className="card p-4">
        <div className="eyebrow mb-3">Esta semana</div>
        <div className="grid grid-cols-7 gap-1.5">
          {week.map((w, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <span className="text-[11px] text-mut font-medium">{DAY_LETTERS[i]}</span>
              <div className={`w-full aspect-[3/4] rounded-xl grid place-items-center border relative ${w.done ? 'bg-gold/15 border-gold/40' : w.isToday ? 'border-blue bg-blue/10' : 'border-line bg-s2'}`}>
                {w.done ? <Check size={16} strokeWidth={2.4} className="text-goldt" /> : w.kind ? <span className="text-skyt"><KIcon k={w.kind} size={17} /></span> : <span className="text-mut text-[10px]">{w.train ? '—' : 'desc.'}</span>}
                {w.exam && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-gold" />}
              </div>
              <span className="text-[11px] text-mut tnum">{w.d.slice(8)}</span>
            </div>
          ))}
        </div>
        <p className="text-[12px] text-mut mt-3 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-gold inline-block" /> Examen · los días de descanso hay movilidad opcional</p>
      </div>

      <div className="card p-4 mt-4">
        <div className="flex items-center gap-2 eyebrow mb-3"><Info size={14} strokeWidth={1.7} /> Por qué este plan</div>
        <div className="space-y-2">{(p.severePain ? ['Solo movilidad suave mientras haya dolor o lesión. Consulta con un profesional.'] : planReasons(p, s)).map((t, i) => <p key={i} className="text-[14px] text-mut leading-snug">· {t}</p>)}</div>
        {wp && <p className="text-[14px] text-mut leading-snug mt-3 pt-3 border-t border-line">Ritmo realista: unos <span className="text-tx font-semibold">{wp.pace.toFixed(2).replace('.', ',')} kg/semana</span>. Para tus {wp.diff.toFixed(1).replace('.', ',')} kg, unas {wp.weeks} semanas.{wp.warn ? ` ${wp.warn}` : ''}</p>}
      </div>

      <div className="eyebrow mt-8 mb-4">Tu camino</div>
      {firstBlock > 0 && <p className="text-mut text-[13px] mb-4">{firstBlock} bloque{firstBlock > 1 ? 's' : ''} anterior{firstBlock > 1 ? 'es' : ''} completado{firstBlock > 1 ? 's' : ''}.</p>}
      {blocks.map((b) => {
        const nodes = Array.from({ length: B }, (_, j) => b * B + j)
        const testDone = b < s.tests.length - 1
        return (
          <div key={b} className="mb-6">
            <div className="flex items-baseline justify-between mb-3"><h3 className="display text-xl">Bloque {b + 1}</h3><span className="text-mut text-[12px]">Semanas {b * 2 + 1}–{b * 2 + 2}</span></div>
            <div className="relative">
              <div className="absolute left-[27px] top-6 bottom-6 w-px border-l border-dashed" style={{ borderColor: 'rgb(var(--mut) / .35)' }} />
              {nodes.map((kk, j) => {
                const status = kk < k ? 'done' : kk === k ? 'current' : 'locked'
                const kind = kindAt(p, kk)
                const sessN = status === 'locked' || status === 'current' ? null : null
                void sessN
                const title = status === 'done' ? countedLogs[kk]?.title ?? KIND_LABEL[kind] : kind === 'fuerza' ? (fCount(p, kk) % 2 === 0 ? 'Fuerza · Piernas y glúteos' : 'Fuerza · Tren superior') : KIND_LABEL[kind]
                return (
                  <button key={kk} onClick={() => open(kk)} className="relative flex items-center gap-4 py-2.5 w-full text-left" style={{ paddingLeft: OFFSETS[j % 4] }}>
                    <div className={`relative z-10 w-14 h-14 rounded-full grid place-items-center shrink-0 ${status === 'done' ? 'bg-gold text-[#05070D]' : status === 'current' ? 'bg-blue text-white node-pulse' : 'bg-s2 text-mut border border-line'}`}>
                      {status === 'done' ? <Check size={24} strokeWidth={2.4} /> : <KIcon k={kind} />}
                    </div>
                    <div className="min-w-0">
                      <div className={`font-semibold text-[15px] truncate ${status === 'locked' ? 'text-mut' : ''}`}>{title}</div>
                      <div className="text-mut text-[12.5px]">{status === 'done' ? `${countedLogs[kk]?.minutes ?? p.minutes} min · ${countedLogs[kk] ? fmtShort(countedLogs[kk].date) : ''}` : status === 'current' ? 'Siguiente sesión' : `${KIND_LABEL[kind]} · ${p.minutes} min`}</div>
                    </div>
                  </button>
                )
              })}
              <button onClick={() => (testDue(s, today) ? nav('/test') : setTestInfo(true))} className="relative flex items-center gap-4 py-2.5 w-full text-left" style={{ paddingLeft: 0 }}>
                <div className={`relative z-10 w-14 h-14 rounded-2xl grid place-items-center shrink-0 border ${testDone ? 'bg-gold text-[#05070D] border-gold' : testDue(s, today) && b === curBlock ? 'bg-blue text-white border-blue node-pulse' : 'bg-s2 text-mut border-line'}`}>
                  {testDone ? <Check size={24} strokeWidth={2.4} /> : <ClipboardCheck size={22} strokeWidth={1.5} />}
                </div>
                <div><div className={`font-semibold text-[15px] ${testDone ? '' : 'text-mut'}`}>Test de forma</div><div className="text-mut text-[12.5px]">Compara tu progreso y recalcula el nivel</div></div>
              </button>
            </div>
          </div>
        )
      })}

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={sheet?.sess.title}>
        {sheet && (
          <div>
            <p className="text-mut text-[14px] mb-4">{sheet.sess.minutes} min · {sheet.sess.subtitle}{sheet.k > k ? ' · Puede ajustarse según cómo vayas' : ''}</p>
            {sheet.sess.steps.filter((x, i, a) => a.findIndex((y) => y.exId === x.exId && y.phase === x.phase) === i).map((st, i) => (
              <div key={i} className="flex justify-between py-2.5 border-b border-line text-[14px]">
                <span>{BY_ID[st.exId].name}</span>
                <span className="text-mut tnum">{st.phase === 'main' ? (st.mode === 'reps' ? `${st.sets}×${st.reps}` : `${st.sets}×${st.secs} s`) : st.phase === 'warm' ? 'Calent.' : 'Estirar'}</span>
              </div>
            ))}
            {sheet.current && <div className="mt-5"><Btn onClick={() => nav('/sesion', { state: { session: sheet.sess } })}>Empezar ahora</Btn></div>}
          </div>
        )}
      </Sheet>
      <Sheet open={testInfo} onClose={() => setTestInfo(false)} title="Test de forma">
        <p className="text-mut text-[14px] leading-snug">El test se repite cada 2 semanas para recalcular tu nivel y enseñarte la mejora. {dueIn > 0 ? `Estará disponible en ${dueIn} día${dueIn > 1 ? 's' : ''}.` : 'Ya puedes hacerlo.'}</p>
        <div className="mt-5"><Btn variant="secondary" onClick={() => { setTestInfo(false); nav('/test') }}>Hacerlo igualmente</Btn></div>
      </Sheet>
      <span className="hidden">{DAY_NAMES[weekdayIdx(today)]}</span>
    </div>
  )
}
function fCount(p: ReturnType<typeof useStore>['profile'] & object, k: number) { let c = 0; for (let i = 0; i < k; i++) if (kindAt(p, i) === 'fuerza') c++; return c }
