import { useEffect, useRef, useState } from 'react'
import { Minus, Play, RotateCcw, Square } from 'lucide-react'
import { Ring } from './ui'
import { beep, unlockAudio } from '../lib/audio'

const Big = ({ n, unit }: { n: number | string; unit: string }) => (
  <div className="text-center"><div className="display text-[84px] leading-none tnum">{n}</div><div className="text-mut text-[14px] mt-1">{unit}</div></div>
)

export function PushupTest({ value, knees, onChange }: { value: number; knees: boolean; onChange: (v: number, knees: boolean) => void }) {
  return (
    <div className="flex flex-col items-center gap-6 mt-2">
      <div className="flex p-1 rounded-xl bg-s2 border border-line w-full">
        {[false, true].map((k) => (
          <button key={String(k)} onClick={() => onChange(value, k)} className={`flex-1 h-10 rounded-lg text-[14px] font-semibold ${knees === k ? 'bg-s1 text-tx' : 'text-mut'}`}>{k ? 'De rodillas' : 'Normales'}</button>
        ))}
      </div>
      <Big n={value} unit="flexiones seguidas" />
      <div className="flex items-center gap-6">
        <button onClick={() => onChange(Math.max(0, value - 1), knees)} className="w-14 h-14 rounded-full card2 grid place-items-center"><Minus size={22} strokeWidth={1.5} /></button>
        <button onClick={() => onChange(value + 1, knees)} className="w-28 h-28 rounded-full bg-blue text-white display text-3xl active:scale-95 transition">+1</button>
      </div>
      <p className="text-mut text-[13px] text-center">Toca +1 con cada repetición. Hasta que la técnica se rompa, sin pasarte.</p>
    </div>
  )
}

export function SquatTest({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [left, setLeft] = useState(60)
  const [run, setRun] = useState(false)
  const end = useRef(0)
  useEffect(() => {
    if (!run) return
    const t = setInterval(() => {
      const l = Math.max(0, Math.ceil((end.current - Date.now()) / 1000))
      setLeft((p) => { if (l !== p && l <= 3 && l > 0) beep(880, 100); if (l === 0 && p !== 0) beep(1320, 400); return l })
      if (l === 0) { setRun(false) }
    }, 200)
    return () => clearInterval(t)
  }, [run])
  const start = () => { unlockAudio(); onChange(0); setLeft(60); end.current = Date.now() + 60000; setRun(true) }
  return (
    <div className="flex flex-col items-center gap-5 mt-2">
      <Ring size={190} stroke={9} progress={left / 60} color="#38BDF8">
        <div className="text-center"><div className="display text-6xl tnum">{left}</div><div className="text-mut text-xs">segundos</div></div>
      </Ring>
      <Big n={value} unit="sentadillas" />
      {run ? (
        <button onClick={() => onChange(value + 1)} className="w-28 h-28 rounded-full bg-blue text-white display text-3xl active:scale-95 transition">+1</button>
      ) : (
        <div className="flex items-center gap-4">
          {left === 0 && <button onClick={() => onChange(Math.max(0, value - 1))} className="w-12 h-12 rounded-full card2 grid place-items-center"><Minus size={20} strokeWidth={1.5} /></button>}
          <button onClick={start} className="h-14 px-8 rounded-2xl bg-gold text-[#05070D] font-semibold flex items-center gap-2">
            {left === 0 ? <><RotateCcw size={18} /> Repetir</> : <><Play size={18} /> Empezar 1 minuto</>}
          </button>
          {left === 0 && <button onClick={() => onChange(value + 1)} className="w-12 h-12 rounded-full card2 grid place-items-center display">+1</button>}
        </div>
      )}
      <p className="text-mut text-[13px] text-center">{run ? 'Toca +1 con cada sentadilla completa.' : 'Cuenta cuántas haces en 1 minuto. Puedes ajustar el número al terminar.'}</p>
    </div>
  )
}

export function PlankTest({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [run, setRun] = useState(false)
  const t0 = useRef(0)
  useEffect(() => {
    if (!run) return
    const t = setInterval(() => onChange(Math.floor((Date.now() - t0.current) / 1000)), 200)
    return () => clearInterval(t)
  }, [run, onChange])
  const start = () => { unlockAudio(); t0.current = Date.now(); onChange(0); setRun(true) }
  const stop = () => { setRun(false); beep(660, 200) }
  return (
    <div className="flex flex-col items-center gap-6 mt-2">
      <Ring size={190} stroke={9} progress={Math.min(1, value / 120)} color="#38BDF8">
        <div className="text-center"><div className="display text-6xl tnum">{value}</div><div className="text-mut text-xs">segundos</div></div>
      </Ring>
      {run ? (
        <button onClick={stop} className="h-14 px-8 rounded-2xl bg-blue text-white font-semibold flex items-center gap-2"><Square size={18} /> Parar</button>
      ) : (
        <button onClick={start} className="h-14 px-8 rounded-2xl bg-gold text-[#05070D] font-semibold flex items-center gap-2">
          {value > 0 ? <><RotateCcw size={18} /> Repetir</> : <><Play size={18} /> Empezar plancha</>}
        </button>
      )}
      <p className="text-mut text-[13px] text-center">Antebrazos y puntas de los pies, cuerpo recto. Para al perder la postura.</p>
    </div>
  )
}
