import { Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import Cover from './Cover'

export function Card({ to, seed, hue, title, sub, round = false, onPlay }: { to: string; seed: number; hue: number; title: string; sub?: string; round?: boolean; onPlay?: () => void }) {
  return (
    <div className="group relative w-36 shrink-0 rounded-xl p-2.5 transition hover:bg-white/5 sm:w-44">
      <Link to={to} className="block" aria-label={`${title}${sub ? ', ' + sub : ''}`}>
        <Cover seed={seed} hue={hue} round={round} className="aspect-square w-full rounded-lg shadow-lg shadow-black/30" />
        <div className="mt-2.5 truncate text-sm font-semibold">{title}</div>
        {sub && <div className="line-clamp-2 text-xs text-mut">{sub}</div>}
      </Link>
      {onPlay && (
        <button onClick={onPlay} aria-label={`Reproducir ${title}`}
          className="absolute bottom-[4.2rem] right-4 grid h-11 w-11 translate-y-2 place-items-center rounded-full bg-acc text-black opacity-0 shadow-xl transition group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100">
          <Play size={20} className="ml-0.5 fill-black" />
        </button>
      )}
    </div>
  )
}

export function Shelf({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="mb-2 px-4 text-xl font-bold md:px-6">{title}</h2>
      <div className="no-bar flex gap-1 overflow-x-auto px-2 md:px-4">{children}</div>
    </section>
  )
}
