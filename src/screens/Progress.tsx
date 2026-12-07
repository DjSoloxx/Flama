import { useState } from 'react'
import { Area, AreaChart, Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Shield } from 'lucide-react'
import { setState, useStore } from '../lib/store'
import { addDays, dateKey, fmtShort, weekStart } from '../lib/dates'
import { ACHIEVEMENTS, DIVISIONS, challengesFor, currentStreak, standings, xpOn } from '../lib/game'
import { Bar as PBar, Btn, Header, Segmented } from '../components/ui'
import { icon } from '../components/icons'

export default function Progress() {
  const s = useStore()
  const [tab, setTab] = useState<'act' | 'liga'>('act')
  return (
    <div>
      <Header title="Progreso" sub="Tu constancia, en datos" />
      <Segmented value={tab} onChange={setTab} options={[{ v: 'act', label: 'Actividad' }, { v: 'liga', label: 'Liga y retos' }]} />
      <div className="mt-5">{tab === 'act' ? <Activity /> : <League />}</div>
    </div>
  )
}

function Activity() {
  const s = useStore()
  const today = dateKey()
  const goal = s.settings.dailyGoal
  const [kg, setKg] = useState('')
  // Heatmap 17 semanas
  const start = addDays(weekStart(today), -16 * 7)
  const cells = Array.from({ length: 17 * 7 }, (_, i) => addDays(start, i))
  const mins: Record<string, number> = {}
  s.logs.forEach((l) => { mins[l.date] = (mins[l.date] ?? 0) + l.minutes })
  const frozen = new Set(s.streak.frozenDates)
  const color = (d: string) => {
    if (d > today) return 'transparent'
    if (xpOn(s, d) >= goal) return '#FFC300'
    if (mins[d]) return `rgba(37,99,235,${Math.min(0.95, 0.5 + mins[d] / 60)})`
    if (frozen.has(d)) return 'rgba(56,189,248,.35)'
    return 'rgb(var(--s2))'
  }
  // Minutos semanales
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const w = addDays(weekStart(today), -(7 - i) * 7)
    const m = s.logs.filter((l) => l.date >= w && l.date <= addDays(w, 6)).reduce((a, l) => a + l.minutes, 0)
    return { w: fmtShort(w), m, cur: i === 7 }
  })
  const wdata = s.weights.slice(-20).map((x) => ({ d: fmtShort(x.date), kg: x.kg }))
  const best = s.streak.best
  const longest = Math.max(0, ...s.logs.map((l) => l.minutes))
  const bestWeek = Math.max(0, ...Array.from(new Set(s.logs.map((l) => weekStart(l.date)))).map((w) => s.logs.filter((l) => l.date >= w && l.date <= addDays(w, 6)).reduce((a, l) => a + l.minutes, 0)))
  const t = s.tests
  const maxT = (f: (x: typeof t[number]) => number) => Math.max(0, ...t.map(f))
  const records = [
    ['Mejor racha', `${best}`, 'días'], ['Sesión más larga', `${longest}`, 'min'], ['Mejor semana', `${bestWeek}`, 'min'], ['Sesiones', `${s.logs.length}`, 'total'],
    ['Flexiones', `${maxT((x) => x.pushups)}`, 'seguidas'], ['Sentadillas', `${maxT((x) => x.squats)}`, 'en 1 min'], ['Plancha', `${maxT((x) => x.plank)}`, 'segundos'],
  ]
  const axis = { fill: '#8B95A7', fontSize: 11 }
  const addWeight = () => { const v = parseFloat(kg.replace(',', '.')); if (v > 20 && v < 300) { setState((d) => { const i = d.weights.findIndex((w) => w.date === today); if (i >= 0) d.weights[i].kg = v; else d.weights.push({ date: today, kg: v }); if (d.profile) d.profile.weight = v }); setKg('') } }

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex items-center justify-between mb-3"><span className="eyebrow">Calendario de racha</span><span className="text-mut text-[12px] flex items-center gap-1"><Shield size={12} strokeWidth={1.7} />{s.streak.freezes}</span></div>
        <div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={{ gridTemplateColumns: 'repeat(17, 1fr)' }}>
          {cells.map((d) => <div key={d} className={`aspect-square rounded-[4px] ${d === today ? 'ring-1 ring-white/40' : ''}`} style={{ background: color(d) }} title={d} />)}
        </div>
        <div className="flex items-center gap-4 mt-3 text-[11px] text-mut">
          <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-[3px] bg-blue inline-block" />Activo</span>
          <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-[3px] bg-gold inline-block" />Objetivo diario</span>
          <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-[3px] inline-block" style={{ background: 'rgba(56,189,248,.35)' }} />Protector</span>
        </div>
        <div className="text-mut text-[12px] mt-2">Racha actual: <span className="text-tx font-semibold tnum">{currentStreak(s, today)}</span> días</div>
      </div>

      <div className="card p-4">
        <div className="eyebrow mb-3">Minutos por semana</div>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeks} margin={{ top: 4, right: 0, left: -28, bottom: 0 }}>
              <XAxis dataKey="w" tick={axis} axisLine={false} tickLine={false} interval={1} />
              <YAxis tick={axis} axisLine={false} tickLine={false} width={40} allowDecimals={false} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,.04)' }} contentStyle={{ background: '#141C2E', border: '1px solid rgba(255,255,255,.08)', borderRadius: 12, fontSize: 12 }} formatter={(v) => [`${v} min`, '']} labelStyle={{ color: '#8B95A7' }} />
              <Bar dataKey="m" radius={[6, 6, 2, 2]}>{weeks.map((w, i) => <Cell key={i} fill={w.cur ? '#2563EB' : '#38BDF8'} fillOpacity={w.cur ? 1 : 0.75} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-4">
        <div className="eyebrow mb-3">Peso</div>
        {wdata.length > 1 ? (
          <div className="h-40"><ResponsiveContainer width="100%" height="100%">
            <AreaChart data={wdata} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
              <defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38BDF8" stopOpacity={0.35} /><stop offset="1" stopColor="#38BDF8" stopOpacity={0} /></linearGradient></defs>
              <XAxis dataKey="d" tick={axis} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis tick={axis} axisLine={false} tickLine={false} domain={['dataMin - 1', 'dataMax + 1']} width={44} tickFormatter={(v) => Math.round(v).toString()} />
              <Tooltip contentStyle={{ background: '#141C2E', border: '1px solid rgba(255,255,255,.08)', borderRadius: 12, fontSize: 12 }} formatter={(v) => [`${v} kg`, '']} labelStyle={{ color: '#8B95A7' }} />
              <Area type="monotone" dataKey="kg" stroke="#38BDF8" strokeWidth={2} fill="url(#wg)" dot={{ r: 3, fill: '#38BDF8', strokeWidth: 0 }} />
            </AreaChart>
          </ResponsiveContainer></div>
        ) : <p className="text-mut text-[14px] mb-3">{wdata.length ? `Último registro: ${wdata[0].kg} kg. Añade otro para ver la curva.` : 'Registra tu peso de vez en cuando (una vez por semana basta).'}</p>}
        <div className="flex gap-2 mt-3"><input type="number" inputMode="decimal" placeholder="Peso de hoy (kg)" value={kg} onChange={(e) => setKg(e.target.value)} /><button onClick={addWeight} disabled={!kg} className="px-5 rounded-xl bg-blue text-white font-semibold disabled:opacity-40">Añadir</button></div>
      </div>

      <div>
        <div className="eyebrow mb-3 mt-2">Récords personales</div>
        <div className="grid grid-cols-2 gap-2.5">
          {records.map(([l, v, u]) => (
            <div key={l} className="card p-4"><div className="text-mut text-[12px]">{l}</div><div className="display text-[30px] tnum mt-1">{v}</div><div className="text-mut text-[12px]">{u}</div></div>
          ))}
        </div>
      </div>

      <div>
        <div className="eyebrow mb-3 mt-4">Medallas</div>
        <div className="grid grid-cols-3 gap-2.5">
          {ACHIEVEMENTS.map((a) => {
            const on = !!s.unlocked[a.id]
            return (
              <div key={a.id} className="card p-3 text-center" style={on ? { borderColor: 'rgba(255,195,0,.4)', boxShadow: '0 0 24px rgba(255,195,0,.08)' } : undefined}>
                <div className={`w-12 h-12 rounded-full mx-auto grid place-items-center ${on ? 'bg-gold/15 text-goldt' : 'bg-s2 text-mut opacity-50'}`}>{icon(a.icon, 22)}</div>
                <div className={`text-[12px] font-semibold mt-2 leading-tight ${on ? '' : 'text-mut'}`}>{a.name}</div>
                <div className="text-[10.5px] text-mut mt-1 leading-tight">{on ? fmtShort(s.unlocked[a.id]) : a.desc}</div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function League() {
  const s = useStore()
  const today = dateKey()
  const wk = weekStart(today)
  const rows = standings(s, wk, s.league.div)
  const me = rows.findIndex((r) => r.you) + 1
  const ch = challengesFor(s, wk)
  const claim = (key: string, xp: number) => setState((d) => { if (d.claimed[key]) return; d.claimed[key] = true; d.bonusXp.push({ date: dateKey(), xp }) })
  const n = rows.length
  return (
    <div className="space-y-4">
      <div className="card p-5">
        <div className="eyebrow">División</div>
        <div className="flex items-end justify-between mt-1">
          <h2 className="display text-[34px] leading-none">{DIVISIONS[s.league.div]}</h2>
          <span className="text-mut text-[13px]">Puesto <span className="text-tx font-semibold tnum">{me}</span> de {n}</span>
        </div>
        <div className="flex gap-1.5 mt-4">{DIVISIONS.map((d, i) => <div key={d} className={`h-1 flex-1 rounded-full ${i <= s.league.div ? 'bg-gold' : 'bg-s2'}`} />)}</div>
        <p className="text-mut text-[12.5px] mt-3 leading-snug">Los 3 primeros suben de división el domingo; los 3 últimos bajan. {s.league.note}</p>
      </div>
      <div className="card divide-y divide-line">
        {rows.map((r, i) => (
          <div key={r.name} className={`flex items-center gap-3 px-4 py-3 ${r.you ? 'bg-blue/10' : ''}`}>
            <span className={`w-6 text-[14px] tnum font-semibold ${i < 3 ? 'text-goldt' : i >= n - 3 ? 'text-red-400' : 'text-mut'}`}>{i + 1}</span>
            <span className={`flex-1 text-[15px] ${r.you ? 'font-bold' : ''}`}>{r.name}</span>
            <span className="tnum text-[14px] text-mut">{r.xp} XP</span>
          </div>
        ))}
      </div>
      <div>
        <div className="eyebrow mb-3 mt-5">Retos de la semana</div>
        <div className="space-y-2.5">
          {ch.map((c) => {
            const done = c.value >= c.target
            return (
              <div key={c.id} className="card p-4">
                <div className="flex items-center justify-between"><span className="font-semibold text-[15px]">{c.title}</span><span className="text-[12px] text-goldt font-semibold tnum">+{c.reward} XP</span></div>
                <div className="mt-3"><PBar value={c.value / c.target} color={done ? 'bg-gold' : 'bg-blue'} /></div>
                <div className="flex items-center justify-between mt-2.5"><span className="text-mut text-[12.5px] tnum">{c.value} / {c.target} {c.unit}</span>
                  {done && !c.claimed && <button onClick={() => claim(c.claimKey, c.reward)} className="px-4 h-8 rounded-full bg-gold text-[#05070D] text-[13px] font-semibold">Reclamar</button>}
                  {c.claimed && <span className="text-[12px] text-mut">Reclamado</span>}</div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="hidden"><Btn>x</Btn></div>
    </div>
  )
}
