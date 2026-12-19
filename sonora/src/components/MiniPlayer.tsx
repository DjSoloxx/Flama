import { Heart, Pause, Play } from 'lucide-react'
import Cover from './Cover'
import { useProgress } from './hooks'
import { lib, toggleLike } from '../lib/library'
import { player, togglePlay } from '../lib/player'
import { ui } from '../lib/ui'

/** Mini reproductor móvil, sobre la barra inferior. */
export default function MiniPlayer() {
  const s = player.use()
  const pos = useProgress()
  const t = s.queue[s.index]
  const liked = lib.use().liked.includes(t?.id ?? '')
  if (!t) return null
  return (
    <div className="relative mx-2 mb-1 overflow-hidden rounded-xl md:hidden" style={{ background: `hsl(${t.hue} 35% 22%)` }}>
      <div className="flex items-center gap-3 p-2">
        <button onClick={() => ui.set({ nowPlaying: true })} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label="Abrir reproductor">
          <Cover seed={t.seed} hue={t.hue} className="h-10 w-10 rounded-md" />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{t.title}</div>
            <div className="truncate text-xs text-white/70">{s.error ?? t.artist}</div>
          </div>
        </button>
        <button onClick={() => toggleLike(t.id)} aria-label={liked ? 'Quitar de favoritas' : 'Añadir a favoritas'} aria-pressed={liked} className="p-2"><Heart size={22} className={liked ? 'fill-acc text-acc' : 'text-white/80'} /></button>
        <button onClick={togglePlay} aria-label={s.playing ? 'Pausar' : 'Reproducir'} className="p-2">{s.playing ? <Pause size={24} className="fill-white" /> : <Play size={24} className="fill-white" />}</button>
      </div>
      <div className="absolute inset-x-2 bottom-0 h-0.5 rounded bg-white/20"><div className="h-full rounded bg-white" style={{ width: `${(pos / t.duration) * 100}%` }} /></div>
    </div>
  )
}
