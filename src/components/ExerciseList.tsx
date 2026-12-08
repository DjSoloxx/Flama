import { useState } from 'react'
import { ChevronRight, ExternalLink, TrendingDown, TrendingUp } from 'lucide-react'
import { BY_ID, EQUIP_LABELS } from '../data/exercises'
import type { Step } from '../lib/types'
import { ExerciseAnim } from './ExerciseAnim'
import { Sheet } from './ui'

const TYPE: Record<string, string> = { cardio: 'Cardio', fuerza: 'Fuerza', core: 'Core', movilidad: 'Movilidad' }
const PHASE = { warm: 'Calentamiento', main: 'Bloque principal', cool: 'Vuelta a la calma' } as const

/** Ficha de un ejercicio: animación grande, técnica, variantes y vídeo */
export function ExerciseSheet({ id, onClose, onOpen }: { id: string | null; onClose: () => void; onOpen: (id: string) => void }) {
  const e = id ? BY_ID[id] : null
  const yt = e ? `https://www.youtube.com/results?search_query=${encodeURIComponent(`cómo hacer ${e.name} ejercicio en casa`)}` : ''
  return (
    <Sheet open={!!e} onClose={onClose} title={e?.name}>
      {e && (
        <div>
          <div className="card2 rounded-2xl py-4 grid place-items-center" style={{ background: '#05070D' }}>
            <ExerciseAnim anim={e.anim} size={300} />
          </div>
          <div className="flex flex-wrap gap-2 mt-4 text-[12px] font-semibold">
            <span className="px-2.5 py-1 rounded-full bg-blue/15 text-skyt">{TYPE[e.type]}</span>
            <span className="px-2.5 py-1 rounded-full bg-s2 text-mut">{e.muscle}</span>
            <span className="px-2.5 py-1 rounded-full bg-s2 text-mut">Nivel {e.level}/5</span>
            {e.impact === 'bajo' && <span className="px-2.5 py-1 rounded-full bg-s2 text-mut">Sin impacto</span>}
            {e.equip.map((q) => <span key={q} className="px-2.5 py-1 rounded-full bg-s2 text-mut">{EQUIP_LABELS[q]}</span>)}
          </div>
          <div className="eyebrow mt-5 mb-2">Cómo se hace</div>
          <ol className="space-y-2">
            {e.tech.map((t, i) => (
              <li key={i} className="flex gap-3 text-[15px] leading-snug"><span className="w-6 h-6 rounded-full bg-s2 grid place-items-center text-[12px] font-bold tnum shrink-0">{i + 1}</span>{t}</li>
            ))}
          </ol>
          {(e.reg || e.prog) && (
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {e.reg ? <button onClick={() => onOpen(e.reg!)} className="card2 p-3 text-left"><div className="text-mut text-[11px] flex items-center gap-1"><TrendingDown size={12} />Más fácil</div><div className="text-[14px] font-semibold mt-1 leading-tight">{BY_ID[e.reg].name}</div></button> : <span />}
              {e.prog ? <button onClick={() => onOpen(e.prog!)} className="card2 p-3 text-left"><div className="text-mut text-[11px] flex items-center gap-1"><TrendingUp size={12} />Más difícil</div><div className="text-[14px] font-semibold mt-1 leading-tight">{BY_ID[e.prog].name}</div></button> : <span />}
            </div>
          )}
          <a href={yt} target="_blank" rel="noopener noreferrer" className="mt-5 h-14 rounded-2xl card2 flex items-center justify-center gap-2 font-semibold text-[15px]"><ExternalLink size={18} strokeWidth={1.5} />Ver vídeo en YouTube</a>
          <p className="text-mut text-[12px] text-center mt-2">El vídeo necesita conexión. La animación funciona sin ella.</p>
        </div>
      )}
    </Sheet>
  )
}

export const dose = (s: Step) => {
  const n = s.sets && s.sets > 1 ? `${s.sets}×` : ''
  return s.mode === 'reps' ? `${n}${s.reps} rep` : `${n}${s.secs} s`
}

/** Lista de ejercicios de una sesión con miniatura animada; cada fila abre su ficha */
export function ExerciseList({ steps }: { steps: Step[] }) {
  const [open, setOpen] = useState<string | null>(null)
  const uniq = steps.filter((s, i, a) => a.findIndex((x) => x.exId === s.exId && x.phase === s.phase) === i)
  return (
    <div>
      {(['warm', 'main', 'cool'] as const).map((ph) => {
        const rows = uniq.filter((s) => s.phase === ph)
        if (!rows.length) return null
        return (
          <div key={ph} className="mb-4">
            <div className="eyebrow mb-2">{PHASE[ph]}</div>
            <div className="space-y-2">
              {rows.map((s) => (
                <button key={s.exId} onClick={() => setOpen(s.exId)} className="w-full card2 p-2.5 pr-3 flex items-center gap-3 text-left active:scale-[0.99] transition">
                  <div className="rounded-xl shrink-0 grid place-items-center overflow-hidden" style={{ background: '#05070D', width: 84, height: 56 }}><ExerciseAnim anim={BY_ID[s.exId].anim} size={92} /></div>
                  <div className="flex-1 min-w-0"><div className="font-semibold text-[14.5px] leading-tight">{BY_ID[s.exId].name}</div><div className="text-mut text-[12.5px] tnum mt-0.5">{dose(s)}</div></div>
                  <ChevronRight size={18} strokeWidth={1.5} className="text-mut shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )
      })}
      <ExerciseSheet id={open} onClose={() => setOpen(null)} onOpen={setOpen} />
    </div>
  )
}
