import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { fmtShort } from '../lib/dates'

export function ExamEditor({ dates, onChange }: { dates: string[]; onChange: (d: string[]) => void }) {
  const [v, setV] = useState('')
  const add = () => { if (v && !dates.includes(v)) onChange([...dates, v].sort()); setV('') }
  return (
    <div>
      <div className="flex gap-2">
        <input type="date" value={v} onChange={(e) => setV(e.target.value)} />
        <button onClick={add} disabled={!v} className="w-12 shrink-0 rounded-xl bg-blue grid place-items-center disabled:opacity-40"><Plus size={20} strokeWidth={1.8} color="#fff" /></button>
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        {dates.map((d) => (
          <span key={d} className="inline-flex items-center gap-2 card2 pl-3 pr-1.5 py-1.5 text-[14px] font-medium tnum">
            {fmtShort(d)}
            <button onClick={() => onChange(dates.filter((x) => x !== d))} className="w-6 h-6 grid place-items-center rounded-full bg-s1"><X size={12} strokeWidth={2} /></button>
          </span>
        ))}
        {!dates.length && <span className="text-mut text-[14px]">Sin exámenes añadidos.</span>}
      </div>
    </div>
  )
}
