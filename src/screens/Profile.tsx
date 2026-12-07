import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ClipboardCheck, Download, RefreshCw, Trash2, Upload } from 'lucide-react'
import { replaceState, defaultState, setState, useStore } from '../lib/store'
import { LEVELS, levelInfo, totalXp } from '../lib/game'
import { Bar, Btn, Header, Segmented, Toast, Toggle, useToast } from '../components/ui'
import { ExamEditor } from '../components/ExamEditor'
import { exportBackup, exportReminder, importBackup } from '../lib/extras'
import { overallLevel } from '../lib/engine'
import { EQUIP_LABELS } from '../data/exercises'

const Row = ({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) => (
  <div className="flex items-center gap-4 py-3.5"><div className="flex-1"><div className="text-[15px] font-medium">{label}</div>{sub && <div className="text-mut text-[12.5px] mt-0.5 leading-snug">{sub}</div>}</div>{children}</div>
)
const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (<div className="mt-6"><div className="eyebrow mb-2.5">{title}</div><div className="card px-4 divide-y divide-line">{children}</div></div>)

export default function Profile() {
  const s = useStore()
  const nav = useNavigate()
  const p = s.profile!
  const xp = totalXp(s)
  const lv = levelInfo(xp)
  const file = useRef<HTMLInputElement>(null)
  const [toast, setToast] = useToast()
  const [hour, setHour] = useState(p.hour)
  const [wipe, setWipe] = useState(false)
  const st = (fn: (d: typeof s) => void) => setState((d) => { fn(d) })

  return (
    <div>
      <Header title={p.name} sub="Perfil" />
      <div className="card p-5">
        <div className="flex items-end justify-between"><div><div className="eyebrow">Nivel</div><div className="display text-[30px] leading-tight mt-1">{lv.name}</div></div><div className="text-right"><div className="display text-[26px] tnum text-goldt">{xp}</div><div className="text-mut text-[12px]">XP totales</div></div></div>
        <div className="mt-4"><Bar value={lv.progress} color="bg-gold" /></div>
        <div className="flex justify-between text-[12px] text-mut mt-2 tnum"><span>{lv.name}</span><span>{lv.next ? `${lv.target - xp} XP para ${lv.next}` : 'Nivel máximo'}</span></div>
        <div className="flex gap-1 mt-4">{LEVELS.map((l, i) => <div key={l.name} className={`flex-1 text-center text-[10px] ${i <= lv.index ? 'text-goldt' : 'text-mut'}`}>{l.name}</div>)}</div>
      </div>

      <Section title="Tu plan">
        <Row label="Forma física" sub={`Nivel ${overallLevel(p)} de 5`}><span /></Row>
        <Row label="Sesiones" sub={`${p.minutes} min · ${p.days} días · ${p.hour}`}><span /></Row>
        <Row label="Material" sub={p.equipment.length ? p.equipment.map((q) => EQUIP_LABELS[q]).join(', ') : 'Solo peso corporal'}><span /></Row>
        <Row label="Rehacer cuestionario" sub="Conserva tu progreso y recalcula el plan"><button onClick={() => nav('/bienvenida')} className="w-10 h-10 rounded-xl bg-s2 grid place-items-center"><RefreshCw size={18} strokeWidth={1.5} /></button></Row>
        <Row label="Repetir test de forma" sub="Cada 2 semanas se recalcula el nivel"><button onClick={() => nav('/test')} className="w-10 h-10 rounded-xl bg-s2 grid place-items-center"><ClipboardCheck size={18} strokeWidth={1.5} /></button></Row>
        {s.banned.length > 0 && <Row label="Ejercicios apartados" sub={`${s.banned.length} por molestias. `}><button onClick={() => st((d) => { d.banned = []; d.swaps = {} })} className="text-skyt text-[13px] font-semibold">Restablecer</button></Row>}
      </Section>

      <Section title="Ajustes">
        <Row label="Pitidos" sub="Últimos 3 segundos"><Toggle on={s.settings.sound} onChange={(v) => st((d) => { d.settings.sound = v })} /></Row>
        <Row label="Voz en español" sub="Cuenta atrás y siguiente ejercicio"><Toggle on={s.settings.voice} onChange={(v) => st((d) => { d.settings.voice = v })} /></Row>
        <div className="py-3.5"><div className="text-[15px] font-medium mb-2.5">Tema</div><Segmented value={s.settings.theme} onChange={(v) => st((d) => { d.settings.theme = v })} options={[{ v: 'dark', label: 'Oscuro' }, { v: 'light', label: 'Claro' }]} /></div>
        <div className="py-3.5"><div className="text-[15px] font-medium mb-2.5">Objetivo diario de XP</div><Segmented value={s.settings.dailyGoal} onChange={(v) => st((d) => { d.settings.dailyGoal = v })} options={[{ v: 40, label: '40' }, { v: 60, label: '60' }, { v: 100, label: '100' }, { v: 150, label: '150' }]} /></div>
      </Section>

      <Section title="Fechas de examen">
        <div className="py-4"><ExamEditor dates={s.exams} onChange={(x) => st((d) => { d.exams = x })} /><p className="text-mut text-[12.5px] mt-3 leading-snug">El día del examen y la víspera, la sesión pasa a pausa activa de 6 minutos (con el Modo exámenes activado).</p></div>
      </Section>

      <Section title="Recordatorio diario">
        <div className="py-4"><div className="flex gap-2"><input type="time" value={hour} onChange={(e) => setHour(e.target.value)} /><button onClick={() => { st((d) => { d.profile!.hour = hour }); exportReminder(hour, p.name); setToast('Abre el archivo .ics para añadirlo al Calendario.') }} className="px-4 rounded-xl bg-blue text-white font-semibold flex items-center gap-2 shrink-0"><Bell size={17} strokeWidth={1.7} />Crear</button></div>
          <p className="text-mut text-[12.5px] mt-3 leading-snug">Genera un evento diario en un archivo .ics para añadirlo al Calendario del iPhone.</p></div>
      </Section>

      <Section title="Copia de seguridad">
        <div className="py-4 space-y-2.5">
          <Btn variant="secondary" onClick={() => exportBackup(s)}><Download size={18} strokeWidth={1.5} />Exportar progreso (JSON)</Btn>
          <Btn variant="secondary" onClick={() => file.current?.click()}><Upload size={18} strokeWidth={1.5} />Importar copia</Btn>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setToast((await importBackup(f)) ? 'Copia importada.' : 'Archivo no válido.'); e.target.value = '' }} />
        </div>
      </Section>

      <div className="mt-6">
        {!wipe ? <Btn variant="ghost" onClick={() => setWipe(true)}><Trash2 size={16} strokeWidth={1.5} />Borrar todos los datos</Btn> : (
          <div className="card p-4 space-y-2.5"><p className="text-[14px] text-mut">Se borrará todo en este dispositivo. Esta acción no se puede deshacer.</p>
            <Btn variant="danger" onClick={() => { replaceState(defaultState()); nav('/bienvenida', { replace: true }) }}>Sí, borrar todo</Btn><Btn variant="ghost" onClick={() => setWipe(false)}>Cancelar</Btn></div>
        )}
      </div>
      <p className="text-center text-mut text-[11.5px] mt-6 leading-snug">Flama no sustituye el consejo médico. Si tienes dolor fuerte o una lesión, consulta con un profesional.</p>
      <Toast msg={toast} />
    </div>
  )
}
