import { Heart, ListMusic, Maximize2, Volume1, Volume2, VolumeX } from 'lucide-react'
import Cover from './Cover'
import Slider from './Slider'
import Transport from './Transport'
import { useProgress } from './hooks'
import { lib, toggleLike } from '../lib/library'
import { player, seek, setVolume, toggleMute } from '../lib/player'
import { ui } from '../lib/ui'
import { fmtTime } from '../lib/types'

/** Barra de reproducción de escritorio. */
export default function PlayerBar() {
  const s = player.use()
  const pos = useProgress()
  const t = s.queue[s.index]
  const liked = lib.use().liked.includes(t?.id ?? '')
  const vol = s.muted ? 0 : s.volume
  const VolIcon = vol === 0 ? VolumeX : vol < 0.5 ? Volume1 : Volume2
  return (
    <footer className="hidden h-[84px] shrink-0 grid-cols-[1fr_minmax(320px,560px)_1fr] items-center gap-4 border-t border-white/5 bg-s1 px-4 md:grid">
      <div className="flex min-w-0 items-center gap-3">
        {t ? (
          <>
            <button onClick={() => ui.set({ nowPlaying: true })} aria-label="Abrir reproductor"><Cover seed={t.seed} hue={t.hue} className="h-14 w-14 rounded-md" /></button>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{t.title}</div>
              <div className="truncate text-xs text-mut">{s.error ?? t.artist}</div>
            </div>
            <button onClick={() => toggleLike(t.id)} aria-label={liked ? 'Quitar de favoritas' : 'Añadir a favoritas'} aria-pressed={liked} className={`p-2 ${liked ? 'text-acc' : 'text-mut hover:text-tx'}`}>
              <Heart size={18} className={liked ? 'fill-acc' : ''} />
            </button>
          </>
        ) : <span className="text-sm text-mut">Elige una canción para empezar</span>}
      </div>
      <div className="flex flex-col gap-1">
        <Transport />
        <div className="group flex items-center gap-2 text-[11px] tabular-nums text-mut">
          <span className="w-9 text-right">{fmtTime(pos)}</span>
          <Slider value={pos} max={t?.duration ?? 0} onCommit={seek} label="Progreso" disabled={!t} />
          <span className="w-9">{fmtTime(t?.duration ?? 0)}</span>
        </div>
      </div>
      <div className="group flex items-center justify-end gap-2">
        <button onClick={() => ui.set({ nowPlaying: true })} aria-label="Cola de reproducción" className="p-2 text-mut hover:text-tx"><ListMusic size={18} /></button>
        <button onClick={toggleMute} aria-label={s.muted ? 'Activar sonido' : 'Silenciar'} className="p-2 text-mut hover:text-tx"><VolIcon size={18} /></button>
        <div className="w-28"><Slider value={vol} max={1} step={0.01} onCommit={setVolume} label="Volumen" /></div>
        <button onClick={() => ui.set({ nowPlaying: true })} aria-label="Pantalla completa" className="p-2 text-mut hover:text-tx"><Maximize2 size={16} /></button>
      </div>
    </footer>
  )
}
