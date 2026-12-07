import { useEffect, useId, useState, type ReactNode } from 'react'
import { animate, AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

/** Llama del logo; apagada cuando no hay racha */
export function Flame({ size = 24, lit = true, glow = false }: { size?: number; lit?: boolean; glow?: boolean }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="296 172 432 636" height={size} width={size * 0.68} style={glow ? { filter: 'drop-shadow(0 0 14px rgba(255,195,0,.45))' } : undefined} aria-hidden>
      <defs>
        <linearGradient id={`f${id}`} x1="0" y1="1" x2="0.3" y2="0"><stop offset="0" stopColor="#FFB800" /><stop offset="1" stopColor="#FFE45C" /></linearGradient>
        <linearGradient id={`c${id}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#1D4ED8" /><stop offset="1" stopColor="#38BDF8" /></linearGradient>
      </defs>
      <path d="M540 180C600 300 720 370 720 560C720 700 628 800 512 800C396 800 304 700 304 575C304 470 360 410 410 350C412 420 440 465 478 480C462 380 480 270 540 180Z" fill={lit ? `url(#f${id})` : 'rgb(var(--mut))'} opacity={lit ? 1 : 0.35} />
      <path d="M520 470C560 540 620 580 620 660C620 722 572 764 512 764C452 764 404 722 404 664C404 615 432 585 458 556C462 590 478 610 498 616C490 568 496 515 520 470Z" fill={lit ? `url(#c${id})` : 'rgb(var(--mut))'} opacity={lit ? 1 : 0.25} />
    </svg>
  )
}

export function Ring({ size = 120, stroke = 10, progress, color = '#FFC300', children, track = 'rgb(var(--s2))' }: { size?: number; stroke?: number; progress: number; color?: string; children?: ReactNode; track?: string }) {
  const r = (size - stroke) / 2
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 absolute inset-0">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: Math.max(0.001, Math.min(1, progress)) }} transition={{ duration: 0.9, ease: 'easeOut' }} />
      </svg>
      <div className="relative">{children}</div>
    </div>
  )
}

export function CountUp({ value, duration = 1.1, className }: { value: number; duration?: number; className?: string }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const c = animate(0, value, { duration, ease: 'easeOut', onUpdate: (x) => setV(Math.round(x)) })
    return () => c.stop()
  }, [value, duration])
  return <span className={`tnum ${className ?? ''}`}>{v}</span>
}

export function Btn({ children, onClick, variant = 'primary', className = '', disabled, type = 'button' }: { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'blue'; className?: string; disabled?: boolean; type?: 'button' | 'submit' }) {
  const base = 'h-14 px-6 rounded-2xl font-semibold text-[16px] flex items-center justify-center gap-2 active:scale-[0.98] transition disabled:opacity-35 w-full'
  const v = {
    primary: 'bg-gold text-[#05070D]',
    blue: 'bg-blue text-white',
    secondary: 'card2 text-tx',
    ghost: 'text-mut',
    danger: 'card2 text-red-400',
  }[variant]
  return <button type={type} disabled={disabled} onClick={onClick} className={`${base} ${v} ${className}`}>{children}</button>
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} role="switch" aria-checked={on} className={`relative w-[52px] h-[30px] rounded-full transition-colors shrink-0 ${on ? 'bg-blue' : 'bg-s2 border border-line'}`}>
      <span className={`absolute top-[3px] left-[3px] w-6 h-6 rounded-full bg-white transition-transform ${on ? 'translate-x-[22px]' : ''}`} />
    </button>
  )
}

export function Segmented<T extends string | number>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex p-1 rounded-xl bg-s2 border border-line">
      {options.map((o) => (
        <button key={String(o.v)} onClick={() => onChange(o.v)} className={`flex-1 h-9 rounded-lg text-[13px] font-semibold transition ${value === o.v ? 'bg-s1 text-tx shadow' : 'text-mut'}`}>{o.label}</button>
      ))}
    </div>
  )
}

export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/60" onClick={onClose} />
          <motion.div className="relative w-full bg-s1 border-t border-line rounded-t-3xl px-5 pt-3 pb-safe max-h-[85vh] overflow-auto" initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 120 }} transition={{ type: 'spring', damping: 30, stiffness: 320 }}>
            <div className="mx-auto w-10 h-1 rounded-full bg-line mb-3" style={{ background: 'rgb(var(--mut) / .4)' }} />
            <div className="flex items-center justify-between mb-3">
              <h3 className="display text-xl">{title}</h3>
              <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-full bg-s2"><X size={18} strokeWidth={1.5} /></button>
            </div>
            <div className="pb-4">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Header({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex items-end justify-between pt-safe pb-4">
      <div>
        {sub && <div className="eyebrow mb-1.5">{sub}</div>}
        <h1 className="display text-[32px] leading-none">{title}</h1>
      </div>
      {right}
    </div>
  )
}

export function Bar({ value, color = 'bg-blue', h = 'h-1.5' }: { value: number; color?: string; h?: string }) {
  return (
    <div className={`${h} w-full rounded-full bg-s2 overflow-hidden`}>
      <motion.div className={`h-full rounded-full ${color}`} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} transition={{ duration: 0.5, ease: 'easeOut' }} />
    </div>
  )
}

export function Toast({ msg }: { msg: string | null }) {
  return (
    <AnimatePresence>
      {msg && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fixed left-5 right-5 z-[60] card2 px-4 py-3 text-[14px] text-center shadow-xl" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 100px)' }}>
          {msg}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(null), 2600); return () => clearTimeout(t) } }, [msg])
  return [msg, setMsg] as const
}
