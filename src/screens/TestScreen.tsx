import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, TrendingUp } from 'lucide-react'
import { Btn, CountUp } from '../components/ui'
import { PlankTest, PushupTest, SquatTest } from '../components/TestSteps'
import { useStore } from '../lib/store'
import { dateKey } from '../lib/dates'
import { saveTest } from '../lib/actions'
import { testDiff } from '../lib/engine'
import type { TestResult } from '../lib/types'

export default function TestScreen() {
  const nav = useNavigate()
  const s = useStore()
  const prev = s.tests[s.tests.length - 1]
  const [i, setI] = useState(0)
  const [push, setPush] = useState(0)
  const [knees, setKnees] = useState(prev?.knees ?? false)
  const [sq, setSq] = useState(0)
  const [pl, setPl] = useState(0)
  const [res, setRes] = useState<TestResult | null>(null)
  const titles = ['Flexiones', 'Sentadillas en 1 minuto', 'Plancha']

  const finish = () => {
    const t: TestResult = { date: dateKey(), pushups: push, knees, squats: sq, plank: pl }
    saveTest(t); setRes(t)
  }
  if (res) {
    const diff = testDiff(prev, res)
    return (
      <div className="fixed inset-0 bg-bg overflow-auto"><div className="max-w-md mx-auto px-5 pt-safe pb-safe min-h-full flex flex-col">
        <div className="pt-10 text-center"><div className="w-16 h-16 mx-auto rounded-full bg-gold/15 grid place-items-center text-goldt"><TrendingUp size={30} strokeWidth={1.5} /></div>
          <h1 className="display text-[30px] mt-5">Test completado</h1><p className="text-mut mt-2">Hemos recalculado tu nivel y ajustado el plan.</p></div>
        <div className="card mt-8 divide-y divide-line">
          {diff.map((d) => (
            <div key={d.label} className="flex items-center justify-between p-4">
              <span className="text-[15px]">{d.label}</span>
              <span className="display text-[22px] tnum"><span className="text-mut">{d.from}</span> → <span className={d.to > d.from ? 'text-goldt' : ''}><CountUp value={d.to} duration={0.7} /></span><span className="text-mut text-sm">{d.unit}</span></span>
            </div>
          ))}
          {!diff.length && <div className="p-4 text-mut">Primer registro guardado.</div>}
        </div>
        <div className="flex-1" /><div className="pt-6"><Btn onClick={() => nav('/', { replace: true })}>Continuar</Btn></div>
      </div></div>
    )
  }
  return (
    <div className="fixed inset-0 bg-bg flex flex-col">
      <div className="px-5 pt-safe"><div className="flex items-center gap-4 h-10">
        <button onClick={() => (i === 0 ? nav(-1) : setI(i - 1))} className="w-9 h-9 -ml-2 grid place-items-center"><ArrowLeft size={22} strokeWidth={1.5} /></button>
        <div className="flex-1 h-[3px] rounded-full bg-s2 overflow-hidden"><div className="h-full bg-blue transition-all" style={{ width: `${((i + 1) / 3) * 100}%` }} /></div>
      </div></div>
      <div className="flex-1 overflow-auto px-5"><div className="max-w-md mx-auto pt-6">
        <div className="eyebrow mb-2">Test de forma · {i + 1}/3</div>
        <h1 className="display text-[30px] leading-[1.05] mb-4">{titles[i]}</h1>
        {i === 0 && <PushupTest value={push} knees={knees} onChange={(v, k) => { setPush(v); setKnees(k) }} />}
        {i === 1 && <SquatTest value={sq} onChange={setSq} />}
        {i === 2 && <PlankTest value={pl} onChange={setPl} />}
      </div></div>
      <div className="px-5 pb-safe pt-3 border-t border-line max-w-md w-full mx-auto"><Btn onClick={() => (i < 2 ? setI(i + 1) : finish())}>{i < 2 ? 'Continuar' : 'Ver resultado'}</Btn></div>
    </div>
  )
}
