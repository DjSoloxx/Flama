import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Check, TriangleAlert } from 'lucide-react'
import type { Activity, Equip, Goal, Pref, Profile, Zone } from '../lib/types'
import { Btn, Flame } from '../components/ui'
import { ExamEditor } from '../components/ExamEditor'
import { PlankTest, PushupTest, SquatTest } from '../components/TestSteps'
import { dateKey } from '../lib/dates'
import { saveProfile } from '../lib/actions'
import { getState } from '../lib/store'
import { levelsFromTest, overallLevel, planReasons, weightPlan } from '../lib/engine'
import { EQUIP_LABELS, ZONE_LABELS } from '../data/exercises'

function Opt({ on, onClick, title, sub, multi }: { on: boolean; onClick: () => void; title: string; sub?: string; multi?: boolean }) {
  return (
    <button onClick={onClick} className={`w-full text-left px-4 py-4 rounded-2xl border transition flex items-center gap-3 ${on ? 'border-blue bg-blue/10' : 'border-line bg-s1'}`}>
      <div className="flex-1">
        <div className="font-semibold text-[16px]">{title}</div>
        {sub && <div className="text-mut text-[13px] mt-0.5">{sub}</div>}
      </div>
      <div className={`w-6 h-6 grid place-items-center border ${multi ? 'rounded-md' : 'rounded-full'} ${on ? 'bg-blue border-blue' : 'border-line'}`}>{on && <Check size={14} strokeWidth={3} color="#fff" />}</div>
    </button>
  )
}
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button onClick={onClick} className={`px-4 h-11 rounded-full border text-[14px] font-medium transition ${on ? 'border-blue bg-blue/10 text-tx' : 'border-line bg-s1 text-mut'}`}>{children}</button>
)
const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
const Field = ({ label, children }: { label: string; children: ReactNode }) => (<label className="block"><div className="eyebrow mb-1.5">{label}</div>{children}</label>)

interface Draft {
  name: string; goal?: Goal; age: string; sex?: 'h' | 'm' | 'o'; height: string; weight: string; target: string
  activity?: Activity; pushups: number; knees: boolean; squats: number; plank: number
  issues: Zone[]; severe: boolean; space: Profile['space']; neighbors: boolean; equipment: Equip[]
  minutes: number; days: number; hour: string; dislikes: string[]; pref: Pref; exams: string[]
}

const DISLIKES = [['burpee', 'Burpees'], ['flexion', 'Flexiones'], ['plancha', 'Planchas'], ['sentadilla', 'Sentadillas'], ['zancada', 'Zancadas'], ['abdominal', 'Abdominales'], ['salto', 'Saltos'], ['escalador', 'Escaladores'], ['fondos', 'Fondos']]

export default function Onboarding() {
  const nav = useNavigate()
  const redo = !!getState().profile
  const prev = getState().profile
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const [d, setD] = useState<Draft>({
    name: prev?.name ?? '', goal: prev?.goal, age: prev?.age?.toString() ?? '', sex: prev?.sex, height: prev?.height?.toString() ?? '', weight: prev?.weight?.toString() ?? '', target: prev?.targetWeight?.toString() ?? '',
    activity: prev?.activity, pushups: 0, knees: false, squats: 0, plank: 0,
    issues: prev?.issues ?? [], severe: prev?.severePain ?? false, space: prev?.space ?? 'medio', neighbors: prev?.neighbors ?? false, equipment: prev?.equipment ?? [],
    minutes: prev?.minutes ?? 15, days: prev?.days ?? 3, hour: prev?.hour ?? '18:00', dislikes: prev?.dislikes ?? [], pref: prev?.pref ?? 'mixto', exams: getState().exams,
  })
  const up = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }))

  const steps: { key: string; title: string; sub?: string; ok: boolean; skip?: string; body: ReactNode }[] = [
    { key: 'welcome', title: '', ok: true, body: null },
    { key: 'name', title: '¿Cómo te llamas?', sub: 'Para que el entrenador sepa a quién ánimar.', ok: d.name.trim().length > 0, body: <input autoFocus type="text" placeholder="Tu nombre" value={d.name} onChange={(e) => up({ name: e.target.value })} className="!text-xl !min-h-[58px]" /> },
    { key: 'goal', title: '¿Cuál es tu objetivo?', sub: 'Ajustamos el ritmo y el tipo de trabajo.', ok: !!d.goal, body: (
      <div className="space-y-3">
        {([['perder', 'Perder peso', 'Más gasto energético, descansos cortos'], ['tonificar', 'Tonificar', 'Fuerza y definición'], ['resistencia', 'Ganar resistencia', 'Intervalos y capacidad aeróbica'], ['energia', 'Tener más energía', 'Movimiento regular, sin agotarte']] as [Goal, string, string][]).map(([v, t, s]) => (
          <Opt key={v} on={d.goal === v} onClick={() => up({ goal: v })} title={t} sub={s} />
        ))}
      </div>) },
    { key: 'data', title: 'Algunos datos', sub: 'Todo opcional. Solo se guarda en tu móvil.', ok: true, skip: 'Omitir', body: (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Edad"><input type="number" inputMode="numeric" value={d.age} onChange={(e) => up({ age: e.target.value })} placeholder="años" /></Field>
          <Field label="Altura"><input type="number" inputMode="numeric" value={d.height} onChange={(e) => up({ height: e.target.value })} placeholder="cm" /></Field>
          <Field label="Peso actual"><input type="number" inputMode="decimal" value={d.weight} onChange={(e) => up({ weight: e.target.value })} placeholder="kg" /></Field>
          <Field label="Peso objetivo"><input type="number" inputMode="decimal" value={d.target} onChange={(e) => up({ target: e.target.value })} placeholder="kg" /></Field>
        </div>
        <div className="flex gap-2">{([['h', 'Hombre'], ['m', 'Mujer'], ['o', 'Otro']] as const).map(([v, l]) => <Chip key={v} on={d.sex === v} onClick={() => up({ sex: v })}>{l}</Chip>)}</div>
      </div>) },
    { key: 'activity', title: '¿Cuánto te mueves ahora?', ok: !!d.activity, body: (
      <div className="space-y-3">
        {([['sedentario', 'Sedentario', 'Casi todo el día sentado'], ['algo', 'Algo activo', 'Paseos y escaleras'], ['aveces', 'Deporte a veces', 'Una o dos veces por semana'], ['regular', 'Entreno regular', 'Tres o más veces por semana']] as [Activity, string, string][]).map(([v, t, s]) => (
          <Opt key={v} on={d.activity === v} onClick={() => up({ activity: v })} title={t} sub={s} />
        ))}
      </div>) },
    { key: 'push', title: 'Test 1 · Flexiones', sub: 'Mide tu empuje de partida.', ok: true, skip: 'No puedo hacerlas', body: <PushupTest value={d.pushups} knees={d.knees} onChange={(v, k) => up({ pushups: v, knees: k })} /> },
    { key: 'squat', title: 'Test 2 · Sentadillas', sub: 'Todas las que puedas en 1 minuto.', ok: true, skip: 'Saltar test', body: <SquatTest value={d.squats} onChange={(v) => up({ squats: v })} /> },
    { key: 'plank', title: 'Test 3 · Plancha', sub: 'Cuánto aguantas con buena postura.', ok: true, skip: 'Saltar test', body: <PlankTest value={d.plank} onChange={(v) => up({ plank: v })} /> },
    { key: 'issues', title: '¿Alguna molestia?', sub: 'Evitaremos los ejercicios que carguen esas zonas.', ok: true, body: (
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(ZONE_LABELS) as Zone[]).map((z) => <Chip key={z} on={d.issues.includes(z)} onClick={() => up({ issues: toggle(d.issues, z) })}>{ZONE_LABELS[z]}</Chip>)}
          <Chip on={d.issues.length === 0 && !d.severe} onClick={() => up({ issues: [], severe: false })}>Ninguna</Chip>
        </div>
        <div className="pt-3">
          <Opt multi on={d.severe} onClick={() => up({ severe: !d.severe })} title="Tengo dolor fuerte o una lesión" sub="Solo ofreceremos movilidad suave" />
          {d.severe && <div className="flex gap-3 mt-3 p-4 rounded-2xl card2 text-[14px] text-mut leading-snug"><TriangleAlert size={20} strokeWidth={1.5} className="text-goldt shrink-0" /><span>Con dolor fuerte o lesión, consulta primero con un profesional sanitario. Mientras tanto, Flama solo propondrá movilidad suave.</span></div>}
        </div>
      </div>) },
    { key: 'env', title: 'Tu entorno', sub: '¿Dónde vas a entrenar?', ok: true, body: (
      <div className="space-y-5">
        <div className="space-y-3">{([['poco', 'Poco espacio', 'Lo justo para una esterilla'], ['medio', 'Espacio medio', 'Puedo moverme un poco'], ['mucho', 'Mucho espacio', 'Sin restricciones']] as const).map(([v, t, s]) => <Opt key={v} on={d.space === v} onClick={() => up({ space: v })} title={t} sub={s} />)}</div>
        <Opt multi on={d.neighbors} onClick={() => up({ neighbors: !d.neighbors })} title="Hay vecinos abajo" sub="Modo sin saltos y de bajo ruido" />
      </div>) },
    { key: 'equip', title: '¿Con qué material cuentas?', sub: 'Sin nada también funciona. Si falta algo, improvisamos.', ok: true, body: (
      <div className="flex flex-wrap gap-2">
        <Chip on={d.equipment.length === 0} onClick={() => up({ equipment: [] })}>Nada</Chip>
        {(Object.keys(EQUIP_LABELS) as Equip[]).map((q) => <Chip key={q} on={d.equipment.includes(q)} onClick={() => up({ equipment: toggle(d.equipment, q) })}>{EQUIP_LABELS[q]}</Chip>)}
      </div>) },
    { key: 'time', title: 'Tu tiempo', sub: 'Corto y constante gana a largo y esporádico.', ok: true, body: (
      <div className="space-y-8">
        <div>
          <div className="flex items-baseline justify-between mb-4"><span className="eyebrow">Minutos por sesión</span><span className="display text-4xl tnum">{d.minutes}<span className="text-mut text-base font-medium"> min</span></span></div>
          <input type="range" min={5} max={30} step={1} value={d.minutes} onChange={(e) => up({ minutes: +e.target.value })} className="w-full" />
          <div className="flex justify-between text-mut text-[12px] mt-2"><span>5</span><span>30</span></div>
        </div>
        <div><div className="eyebrow mb-3">Días por semana</div><div className="flex gap-2">{[2, 3, 4, 5, 6].map((n) => <button key={n} onClick={() => up({ days: n })} className={`flex-1 h-14 rounded-2xl border display text-xl ${d.days === n ? 'border-blue bg-blue/10' : 'border-line bg-s1 text-mut'}`}>{n}</button>)}</div></div>
        <Field label="Hora preferida"><input type="time" value={d.hour} onChange={(e) => up({ hour: e.target.value })} /></Field>
      </div>) },
    { key: 'prefs', title: 'Tus preferencias', sub: 'Lo que no te guste, fuera del plan.', ok: true, body: (
      <div className="space-y-6">
        <div className="space-y-3">{([['mixto', 'Mixto', 'Fuerza, cardio y core'], ['fuerza', 'Más fuerza', 'Músculo y tonificación'], ['cardio', 'Más cardio', 'Intervalos y quema']] as [Pref, string, string][]).map(([v, t, s]) => <Opt key={v} on={d.pref === v} onClick={() => up({ pref: v })} title={t} sub={s} />)}</div>
        <div><div className="eyebrow mb-3">No me gustan</div><div className="flex flex-wrap gap-2">{DISLIKES.map(([k, l]) => <Chip key={k} on={d.dislikes.includes(k)} onClick={() => up({ dislikes: toggle(d.dislikes, k) })}>{l}</Chip>)}</div></div>
      </div>) },
    { key: 'exams', title: 'Fechas de examen', sub: 'El día del examen y la víspera: pausa activa de 6 minutos. Editable después.', ok: true, skip: 'No tengo ahora', body: <ExamEditor dates={d.exams} onChange={(x) => up({ exams: x })} /> },
    { key: 'done', title: '', ok: true, body: null },
  ]
  const total = steps.length
  const step = steps[i]
  const next = () => { setDir(1); setI((x) => Math.min(total - 1, x + 1)) }
  const back = () => { if (i === 0) { if (redo) nav('/perfil'); return } setDir(-1); setI((x) => x - 1) }

  const build = (): Profile => ({
    name: d.name.trim(), goal: d.goal ?? 'tonificar', activity: d.activity ?? 'algo',
    age: +d.age || undefined, sex: d.sex, height: +d.height || undefined, weight: +d.weight || undefined, targetWeight: +d.target || undefined,
    test: { date: dateKey(), pushups: d.pushups, knees: d.knees, squats: d.squats, plank: d.plank },
    issues: d.issues, severePain: d.severe, space: d.space, neighbors: d.neighbors, equipment: d.equipment,
    minutes: d.minutes, days: d.days, hour: d.hour, dislikes: d.dislikes, pref: d.pref,
  })
  const finish = () => { saveProfile(build(), d.exams, redo); nav('/', { replace: true }) }

  return (
    <div className="fixed inset-0 bg-bg flex flex-col">
      {i > 0 && i < total - 1 && (
        <div className="px-5 pt-safe">
          <div className="flex items-center gap-4 h-10">
            <button onClick={back} className="w-9 h-9 -ml-2 grid place-items-center"><ArrowLeft size={22} strokeWidth={1.5} /></button>
            <div className="flex-1 h-[3px] rounded-full bg-s2 overflow-hidden"><motion.div className="h-full bg-blue" animate={{ width: `${(i / (total - 2)) * 100}%` }} /></div>
            <span className="text-mut text-[12px] tnum w-10 text-right">{i}/{total - 2}</span>
          </div>
        </div>
      )}
      <div className="flex-1 overflow-auto px-5">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div key={step.key} custom={dir} initial={{ opacity: 0, x: 30 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 * dir }} transition={{ duration: 0.22 }} className="pt-6 pb-6 max-w-md mx-auto">
            {step.key === 'welcome' && (
              <div className="min-h-[80vh] flex flex-col items-center justify-center text-center">
                <div className="relative"><div className="absolute inset-0 -m-10 rounded-full blur-3xl bg-blue/20" /><div className="relative"><Flame size={120} glow /></div></div>
                <h1 className="display text-5xl mt-10">Flama</h1>
                <p className="text-mut text-[17px] mt-3 max-w-xs leading-snug">Entrena en casa, sin material y en poco tiempo. Un plan hecho a tu medida y una racha que no quieres romper.</p>
                <p className="text-mut text-[13px] mt-6">Unos 2 minutos de preguntas. Cero cuentas.</p>
              </div>
            )}
            {step.key === 'done' && <Done p={build()} />}
            {step.key !== 'welcome' && step.key !== 'done' && (
              <>
                <h1 className="display text-[30px] leading-[1.05]">{step.title}</h1>
                {step.sub && <p className="text-mut text-[15px] mt-2 mb-6 leading-snug">{step.sub}</p>}
                {!step.sub && <div className="h-6" />}
                {step.body}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="px-5 pb-safe pt-3 border-t border-line max-w-md w-full mx-auto">
        {step.skip && <button onClick={() => { if (step.key === 'push') up({ pushups: 0 }); next() }} className="w-full text-mut text-[14px] py-2 mb-1">{step.skip}</button>}
        {step.key === 'welcome' ? <Btn onClick={next}>Empezar</Btn> : step.key === 'done' ? <Btn onClick={finish}>Entrar a Flama</Btn> : <Btn onClick={next} disabled={!step.ok}>Continuar</Btn>}
      </div>
    </div>
  )
}

function Done({ p }: { p: Profile }) {
  const l = levelsFromTest(p.test, p.activity)
  const s = { ...getState(), profile: p }
  const wp = weightPlan(p)
  return (
    <div>
      <div className="grid place-items-center pt-4"><Flame size={72} glow /></div>
      <h1 className="display text-[32px] text-center mt-6">Tu plan está listo, {p.name}</h1>
      <p className="text-mut text-center mt-2">Nivel {overallLevel(p)} de 5 · {p.days} días · {p.minutes} min</p>
      <div className="grid grid-cols-4 gap-2 mt-6">
        {([['Empuje', l.upper], ['Piernas', l.lower], ['Core', l.core], ['Cardio', l.cardio]] as const).map(([n, v]) => (
          <div key={n} className="card py-3 text-center"><div className="display text-2xl tnum">{v}</div><div className="text-mut text-[11px] mt-0.5">{n}</div></div>
        ))}
      </div>
      <div className="card p-4 mt-4 space-y-2.5">
        <div className="eyebrow">Por qué este plan</div>
        {p.severePain ? <p className="text-[14px] text-mut">Solo movilidad suave mientras tengas dolor o lesión. Consulta con un profesional.</p> : planReasons(p, s).map((t, i) => <p key={i} className="text-[14px] text-mut leading-snug">· {t}</p>)}
      </div>
      {wp && (
        <div className="card p-4 mt-3 text-[14px] text-mut leading-snug">
          <div className="eyebrow mb-2">Ritmo realista</div>
          Perder {wp.diff.toFixed(1).replace('.', ',')} kg a {wp.pace.toFixed(2).replace('.', ',')} kg/semana son unas <span className="text-tx font-semibold">{wp.weeks} semanas</span>. Sin atajos ni dietas extremas.
          {wp.warn && <p className="mt-2 text-goldt">{wp.warn}</p>}
        </div>
      )}
    </div>
  )
}
