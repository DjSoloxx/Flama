import { Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from 'lucide-react'
import { cycleRepeat, next, player, prev, toggleShuffle, togglePlay } from '../lib/player'

export default function Transport({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const { playing, shuffle, repeat, queue } = player.use()
  const none = !queue.length
  const big = size === 'lg'
  const side = 'p-2 text-mut hover:text-tx disabled:opacity-40'
  return (
    <div className={`flex items-center justify-center ${big ? 'gap-5' : 'gap-3'}`}>
      <button onClick={toggleShuffle} aria-label="Aleatorio" aria-pressed={shuffle} className={`${side} ${shuffle ? '!text-acc' : ''}`}><Shuffle size={big ? 22 : 18} /></button>
      <button onClick={prev} disabled={none} aria-label="Anterior" className={side}><SkipBack size={big ? 28 : 22} className="fill-current" /></button>
      <button onClick={togglePlay} disabled={none} aria-label={playing ? 'Pausar' : 'Reproducir'}
        className={`grid place-items-center rounded-full bg-white text-black transition active:scale-95 disabled:opacity-40 ${big ? 'h-16 w-16' : 'h-10 w-10'}`}>
        {playing ? <Pause size={big ? 28 : 20} className="fill-black" /> : <Play size={big ? 28 : 20} className="ml-0.5 fill-black" />}
      </button>
      <button onClick={() => next()} disabled={none} aria-label="Siguiente" className={side}><SkipForward size={big ? 28 : 22} className="fill-current" /></button>
      <button onClick={cycleRepeat} aria-label={`Repetir: ${repeat === 'off' ? 'no' : repeat === 'all' ? 'todo' : 'una'}`} className={`${side} ${repeat !== 'off' ? '!text-acc' : ''}`}>
        {repeat === 'one' ? <Repeat1 size={big ? 22 : 18} /> : <Repeat size={big ? 22 : 18} />}
      </button>
    </div>
  )
}
