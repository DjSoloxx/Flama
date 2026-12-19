import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Clock, Pencil, Play, Shuffle, Trash2 } from 'lucide-react'
import Cover from '../components/Cover'
import { Card, Shelf } from '../components/Cards'
import TrackRow from '../components/TrackRow'
import { ALBUMS } from '../lib/catalog'
import { deletePlaylist, lib, renamePlaylist, resolveCollection } from '../lib/library'
import { playShuffled, playTracks } from '../lib/player'
import { toast } from '../lib/ui'

export default function Collection() {
  const { kind = '', id = '' } = useParams()
  const nav = useNavigate()
  const s = lib.use()
  const [editing, setEditing] = useState(false)
  const c = resolveCollection(kind, decodeURIComponent(id), s)
  if (!c) return (
    <div className="px-6 py-20 text-center"><p className="text-lg font-bold">No encontramos esto</p><p className="mt-1 text-mut">Puede que se haya eliminado.</p>
      <button onClick={() => nav('/')} className="mt-5 rounded-full bg-white px-6 py-2.5 font-bold text-black">Ir al inicio</button></div>
  )
  const total = c.tracks.reduce((a, t) => a + t.duration, 0)
  const mins = Math.round(total / 60)
  const sub = [c.subtitle, c.tracks.length ? `${c.tracks.length} ${c.tracks.length === 1 ? 'canción' : 'canciones'} · ${mins} min` : ''].filter(Boolean).join(' · ')
  const artistAlbums = c.kind === 'artist' ? ALBUMS.filter((a) => a.artist === c.id) : []
  const pl = c.kind === 'playlist' ? s.playlists.find((p) => p.id === c.id) : undefined

  return (
    <div className="pb-6">
      <div className="px-4 pb-5 pt-6 md:px-6 md:pt-10" style={{ background: `linear-gradient(180deg, hsl(${c.hue} 45% 30%) 0%, transparent 100%)` }}>
        <div className="flex flex-col items-center gap-5 text-center md:flex-row md:items-end md:text-left">
          {c.kind === 'liked' ? <div className="grid h-48 w-48 place-items-center rounded-xl bg-gradient-to-br from-acc2 to-acc shadow-2xl md:h-56 md:w-56"><svg viewBox="0 0 24 24" className="h-20 w-20 fill-white"><path d="M12 21s-7.5-4.6-9.5-9.2C1 8 3.2 4.5 6.7 4.5c2 0 3.7 1.1 5.3 3 1.6-1.9 3.3-3 5.3-3 3.5 0 5.7 3.5 4.2 7.3C19.5 16.4 12 21 12 21Z" /></svg></div>
            : <Cover seed={c.seed} hue={c.hue} round={c.kind === 'artist'} className="h-48 w-48 rounded-xl shadow-2xl shadow-black/50 md:h-56 md:w-56" />}
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-white/70">{c.label}</div>
            {editing && pl ? (
              <form onSubmit={(e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get('n') as string; renamePlaylist(pl.id, v); setEditing(false) }} className="my-1">
                <input name="n" defaultValue={pl.name} autoFocus maxLength={60} aria-label="Nombre de la playlist" onBlur={(e) => { renamePlaylist(pl.id, e.target.value); setEditing(false) }} className="w-full rounded-lg bg-black/30 px-3 py-2 text-2xl font-extrabold outline-none ring-2 ring-white/40" />
              </form>
            ) : <h1 className="break-words text-3xl font-extrabold md:text-6xl">{c.title}</h1>}
            <p className="mt-2 text-sm text-white/70">{sub}</p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-center gap-3 md:justify-start">
          <button disabled={!c.tracks.length} onClick={() => playTracks(c.tracks, 0, c.title)} aria-label={`Reproducir ${c.title}`}
            className="grid h-14 w-14 place-items-center rounded-full bg-acc text-black shadow-lg transition hover:scale-105 active:scale-95 disabled:opacity-40"><Play size={26} className="ml-1 fill-black" /></button>
          <button disabled={!c.tracks.length} onClick={() => playShuffled(c.tracks, c.title)} aria-label="Reproducir en aleatorio" className="rounded-full p-3 text-mut hover:text-tx disabled:opacity-40"><Shuffle size={26} /></button>
          {pl && (
            <>
              <button onClick={() => setEditing(true)} aria-label="Renombrar playlist" className="rounded-full p-3 text-mut hover:text-tx"><Pencil size={22} /></button>
              <button onClick={() => { if (confirm(`¿Eliminar «${pl.name}»?`)) { deletePlaylist(pl.id); toast('Playlist eliminada'); nav('/library', { replace: true }) } }} aria-label="Eliminar playlist" className="rounded-full p-3 text-mut hover:text-red-400"><Trash2 size={22} /></button>
            </>
          )}
        </div>
      </div>

      <div className="px-2 md:px-4">
        {c.tracks.length > 0 && (
          <div className="mb-1 hidden items-center gap-3 border-b border-white/10 px-2 py-2 text-xs uppercase tracking-wider text-mut md:flex">
            <span className="w-6 text-center">#</span><span className="flex-1">Título</span><span className="w-1/4">Álbum</span><span className="w-10 text-right pr-0"><Clock size={14} className="ml-auto" aria-label="Duración" /></span><span className="w-[84px]" />
          </div>
        )}
        {c.tracks.map((t, i) => <TrackRow key={t.id} track={t} index={i} list={c.tracks} source={c.title} playlistId={pl?.id} showIndex />)}
        {!c.tracks.length && (
          <div className="px-4 py-14 text-center">
            <p className="text-lg font-bold">{c.kind === 'liked' ? 'Aún no tienes favoritas' : c.kind === 'imported' ? 'Todavía no has importado nada' : 'Esta lista está vacía'}</p>
            <p className="mx-auto mt-1 max-w-xs text-mut">{c.kind === 'liked' ? 'Toca el corazón de cualquier canción para guardarla aquí.' : 'Busca canciones y añádelas desde el menú «⋯».'}</p>
            <button onClick={() => nav('/search')} className="mt-5 rounded-full bg-white px-6 py-2.5 font-bold text-black">Buscar canciones</button>
          </div>
        )}
      </div>
      {artistAlbums.length > 0 && <div className="mt-6"><Shelf title="Álbumes">{artistAlbums.map((a) => <Card key={a.id} to={`/c/album/${a.id}`} seed={a.seed} hue={a.hue} title={a.title} sub={a.artist} />)}</Shelf></div>}
    </div>
  )
}
