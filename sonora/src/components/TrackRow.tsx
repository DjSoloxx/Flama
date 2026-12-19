import { Heart, MoreHorizontal, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import Cover from './Cover'
import { player, playTracks } from '../lib/player'
import { lib, toggleLike } from '../lib/library'
import { ui } from '../lib/ui'
import { fmtTime, type Track } from '../lib/types'
import { albumOf } from '../lib/catalog'

export default function TrackRow({
  track, index, list, source, playlistId, showIndex = false,
}: { track: Track; index: number; list: Track[]; source: string; playlistId?: string; showIndex?: boolean }) {
  const { queue, index: qi, playing } = player.use()
  const liked = lib.use().liked.includes(track.id)
  const isCur = queue[qi]?.id === track.id
  const al = albumOf(track)
  return (
    <div className={`group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-white/5 ${isCur ? 'bg-white/5' : ''}`}>
      <button
        onClick={() => playTracks(list, index, source)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
        aria-label={`Reproducir ${track.title} de ${track.artist}`}
      >
        {showIndex ? (
          <span className="relative w-6 shrink-0 text-center text-sm tabular-nums text-mut">
            {isCur ? <span className={`eq ${playing ? '' : 'paused'}`}><span /><span /><span /></span> : <><span className="group-hover:hidden">{index + 1}</span><Play size={14} className="mx-auto hidden fill-white text-white group-hover:block" /></>}
          </span>
        ) : (
          <div className="relative">
            <Cover seed={track.seed} hue={track.hue} className="h-11 w-11 rounded-md" />
            {isCur && <div className="absolute inset-0 grid place-items-center rounded-md bg-black/50"><span className={`eq ${playing ? '' : 'paused'}`}><span /><span /><span /></span></div>}
          </div>
        )}
        <div className="min-w-0">
          <div className={`truncate text-[15px] font-medium ${isCur ? 'text-acc' : ''}`}>{track.title}</div>
          <div className="truncate text-sm text-mut">{track.artist}</div>
        </div>
      </button>
      {al ? <Link to={`/c/album/${al.id}`} className="hidden w-1/4 truncate text-sm text-mut hover:text-tx hover:underline md:block">{track.album}</Link>
        : <span className="hidden w-1/4 truncate text-sm text-mut md:block">{track.album}</span>}
      <button onClick={() => toggleLike(track.id)} aria-label={liked ? 'Quitar de favoritas' : 'Añadir a favoritas'} aria-pressed={liked}
        className={`p-2 ${liked ? 'text-acc' : 'text-mut opacity-70 hover:text-tx md:opacity-0 md:group-hover:opacity-100'}`}>
        <Heart size={18} className={liked ? 'fill-acc' : ''} />
      </button>
      <span className="hidden w-10 text-right text-sm tabular-nums text-mut sm:block">{fmtTime(track.duration)}</span>
      <button onClick={() => ui.set({ menu: { track, playlistId } })} aria-label={`Más opciones para ${track.title}`} className="p-2 text-mut hover:text-tx">
        <MoreHorizontal size={20} />
      </button>
    </div>
  )
}
