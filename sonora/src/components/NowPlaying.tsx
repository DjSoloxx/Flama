import { useEffect, useState } from 'react'
import { ChevronDown, Heart, ListMusic, MoreHorizontal, Volume2, X } from 'lucide-react'
import Cover from './Cover'
import Slider from './Slider'
import Transport from './Transport'
import Visualizer from './Visualizer'
import { useProgress } from './hooks'
import { lib, toggleLike } from '../lib/library'
import { jumpTo, player, removeFromQueue, seek, setVolume } from '../lib/player'
import { ui } from '../lib/ui'
import { fmtTime } from '../lib/types'

export default function NowPlaying() {
  const open = ui.use().nowPlaying
  const s = player.use()
  const pos = useProgress()
  const [view, setView] = useState<'cover' | 'queue'>('cover')
  const t = s.queue[s.index]
  const liked = lib.use().liked.includes(t?.id ?? '')
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && !ui.get().menu && ui.set({ nowPlaying: false })
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])
  if (!open) return null
  const close = () => ui.set({ nowPlaying: false })
  return (
    <div role="dialog" aria-modal="true" aria-label="Reproduciendo" className="anim-up fixed inset-0 z-40 flex flex-col"
      style={{ background: `linear-gradient(180deg, hsl(${t?.hue ?? 0} 45% 28%) 0%, #0a0a0f 85%)` }}>
      <header className="safe-t flex items-center justify-between px-3 pt-3">
        <button onClick={close} aria-label="Cerrar reproductor" className="p-2"><ChevronDown size={28} /></button>
        <div className="min-w-0 text-center">
          <div className="text-[11px] uppercase tracking-wider text-white/60">Reproduciendo desde</div>
          <div className="truncate text-sm font-semibold">{s.source || 'Tu música'}</div>
        </div>
        <button onClick={() => t && ui.set({ menu: { track: t } })} aria-label="Más opciones" className="p-2"><MoreHorizontal size={24} /></button>
      </header>

      {!t ? (
        <div className="grid flex-1 place-items-center text-mut">Nada sonando todavía</div>
      ) : view === 'cover' ? (
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-7">
          <Cover seed={t.seed} hue={t.hue} className="aspect-square w-full rounded-xl shadow-2xl shadow-black/50" />
          <Visualizer className="mt-4 h-10 w-full" />
        </div>
      ) : (
        <div className="scroll-y mx-auto w-full max-w-xl flex-1 px-4 py-3">
          <h2 className="mb-2 px-2 text-sm font-semibold text-mut">Sonando ahora</h2>
          <QueueRow i={s.index} />
          <h2 className="mb-2 mt-5 px-2 text-sm font-semibold text-mut">A continuación</h2>
          {s.index + 1 >= s.queue.length ? <p className="px-2 text-sm text-mut">No hay más canciones en la cola.</p> :
            s.queue.map((_, i) => i > s.index && <QueueRow key={`${i}-${s.queue[i].id}`} i={i} removable />)}
        </div>
      )}

      {t && (
        <div className="safe-b mx-auto w-full max-w-md px-7 pb-5 pt-2">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="truncate text-xl font-bold">{t.title}</div>
              <div className="truncate text-white/70">{s.error ?? t.artist}</div>
            </div>
            <button onClick={() => toggleLike(t.id)} aria-label={liked ? 'Quitar de favoritas' : 'Añadir a favoritas'} aria-pressed={liked} className="p-2">
              <Heart size={26} className={liked ? 'fill-acc text-acc' : ''} />
            </button>
          </div>
          <div className="group mt-2">
            <Slider value={pos} max={t.duration} onCommit={seek} label="Progreso" big />
            <div className="flex justify-between text-xs tabular-nums text-white/60"><span>{fmtTime(pos)}</span><span>-{fmtTime(t.duration - pos)}</span></div>
          </div>
          <div className="mt-1"><Transport size="lg" /></div>
          <div className="mt-3 flex items-center justify-between gap-4">
            <div className="group hidden flex-1 items-center gap-2 sm:flex"><Volume2 size={16} className="text-mut" /><Slider value={s.muted ? 0 : s.volume} max={1} step={0.01} onCommit={setVolume} label="Volumen" /></div>
            <button onClick={() => setView(view === 'cover' ? 'queue' : 'cover')} aria-pressed={view === 'queue'} aria-label="Cola de reproducción"
              className={`ml-auto rounded-full p-2 ${view === 'queue' ? 'bg-white/15 text-acc' : 'text-mut hover:text-tx'}`}><ListMusic size={22} /></button>
          </div>
        </div>
      )}
    </div>
  )
}

function QueueRow({ i, removable = false }: { i: number; removable?: boolean }) {
  const s = player.use()
  const t = s.queue[i]
  return (
    <div className="flex items-center gap-1 rounded-lg hover:bg-white/5">
      <button onClick={() => jumpTo(i)} className="flex min-w-0 flex-1 items-center gap-3 p-2 text-left" aria-label={`Reproducir ${t.title}`}>
        <Cover seed={t.seed} hue={t.hue} className="h-10 w-10 rounded-md" />
        <div className="min-w-0">
          <div className={`truncate text-sm font-medium ${i === s.index ? 'text-acc' : ''}`}>{t.title}</div>
          <div className="truncate text-xs text-mut">{t.artist}</div>
        </div>
      </button>
      {removable && <button onClick={() => removeFromQueue(i)} aria-label={`Quitar ${t.title} de la cola`} className="p-2 text-mut hover:text-tx"><X size={18} /></button>}
    </div>
  )
}
