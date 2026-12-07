import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Award, Shield, Check } from 'lucide-react'
import { useStore } from '../lib/store'
import { rateEffort } from '../lib/actions'
import { ACHIEVEMENTS, coachMessage } from '../lib/game'
import { Btn, CountUp, Flame } from '../components/ui'
import { icon } from '../components/icons'

export default function Summary() {
  const { id } = useParams()
  const nav = useNavigate()
  const s = useStore()
  const log = s.logs.find((l) => l.id === id)
  const [note, setNote] = useState('')
  const msg = useMemo(() => log ? coachMessage({ kind: log.kind, streak: log.streakAfter, xp: log.xp, exam: log.examDay, effort: undefined, seed: parseInt(log.id.slice(-4), 10) }) : '', [log])
  if (!log) return <Navigate to="/" replace />
  const rate = (e: 'facil' | 'ok' | 'duro') => setNote(rateEffort(log.id, e))

  return (
    <div className="fixed inset-0 overflow-auto bg-bg">
      <div className="max-w-md mx-auto px-5 pt-safe pb-safe min-h-full flex flex-col">
        <div className="relative grid place-items-center pt-10">
          <div className="absolute w-64 h-64 rounded-full gold-pulse" style={{ background: 'radial-gradient(circle, rgba(255,195,0,.28), transparent 65%)' }} />
          {[0, 1].map((i) => (
            <motion.div key={i} className="absolute w-28 h-28 rounded-full border border-gold" initial={{ scale: 0.7, opacity: 0.8 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ duration: 2.4, delay: i * 1.2, repeat: Infinity, ease: 'easeOut' }} />
          ))}
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', damping: 14 }}><Flame size={104} glow /></motion.div>
        </div>
        <div className="text-center mt-8">
          <div className="eyebrow">{log.kind === 'pausa' ? 'Pausa completada' : 'Sesión completada'}</div>
          <div className="display text-[72px] leading-none mt-2 text-goldt"><span className="text-[40px] mr-1">+</span><CountUp value={log.xp} /><span className="text-2xl ml-2">XP</span></div>
        </div>
        <div className="grid grid-cols-3 gap-2 mt-8">
          {[['Minutos', log.minutes], ['Racha', log.streakAfter], ['Ejercicios', new Set(log.exercises.map((e) => e.id)).size]].map(([l, v]) => (
            <div key={l as string} className="card py-4 text-center"><div className="display text-3xl tnum"><CountUp value={v as number} duration={0.8} /></div><div className="text-mut text-[12px] mt-1">{l}</div></div>
          ))}
        </div>
        <div className="card p-4 mt-3 text-[15px] leading-snug"><div className="eyebrow mb-1.5">Tu entrenador</div>{msg}</div>

        {log.newAch.length > 0 && (
          <div className="mt-3 space-y-2">
            {log.newAch.map((a) => {
              const def = ACHIEVEMENTS.find((x) => x.id === a)
              return (
                <div key={a} className="card p-3.5 flex items-center gap-3 border-gold/40" style={{ borderColor: 'rgba(255,195,0,.35)' }}>
                  <div className="w-10 h-10 rounded-full grid place-items-center bg-gold/15 text-goldt">{a === 'freeze' ? <Shield size={20} strokeWidth={1.5} /> : icon(def?.icon ?? 'Award', 20)}</div>
                  <div><div className="font-semibold text-[15px]">{a === 'freeze' ? 'Protector de racha' : def?.name}</div><div className="text-mut text-[12.5px]">{a === 'freeze' ? 'Ganado por 7 días seguidos' : 'Logro desbloqueado'}</div></div>
                </div>
              )
            })}
          </div>
        )}

        <div className="mt-6">
          {log.effort ? (
            <div className="card2 p-4 text-[14px] text-mut flex gap-3"><Check size={18} strokeWidth={2} className="text-skyt shrink-0 mt-0.5" /><span>{note || 'Valoración guardada.'}</span></div>
          ) : (
            <>
              <div className="eyebrow mb-3 text-center">¿Cómo ha ido el esfuerzo?</div>
              <div className="grid grid-cols-3 gap-2">
                {([['facil', 'Fácil'], ['ok', 'Adecuado'], ['duro', 'Muy duro']] as const).map(([v, l]) => (
                  <button key={v} onClick={() => rate(v)} className="card h-14 font-semibold text-[15px] active:scale-[0.97] transition">{l}</button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="flex-1" />
        <div className="pt-6"><Btn variant={log.effort ? 'primary' : 'secondary'} onClick={() => nav('/', { replace: true })}>Continuar</Btn></div>
        <Award className="hidden" />
      </div>
    </div>
  )
}
