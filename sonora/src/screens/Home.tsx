import { Heart, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import Cover from '../components/Cover'
import { Card, Shelf } from '../components/Cards'
import { ALBUMS, MIXES } from '../lib/catalog'
import { getTracks, lib, resolveCollection } from '../lib/library'
import { playTracks } from '../lib/player'
import TrackRow from '../components/TrackRow'

const greeting = () => {
  const h = new Date().getHours()
  return h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'
}

export default function Home() {
  const s = lib.use()
  const recent = getTracks(s.recent)
  const quick = MIXES.slice(0, 5)
  const play = (kind: string, id: string) => { const c = resolveCollection(kind, id); if (c) playTracks(c.tracks, 0, c.title) }
  return (
    <div className="pb-6">
      <div className="px-4 pb-4 pt-6 md:px-6" style={{ background: 'linear-gradient(180deg, #2a1a30 0%, transparent 100%)' }}>
        <h1 className="mb-4 text-2xl font-extrabold md:text-3xl">{greeting()}</h1>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          <Link to="/c/liked/liked" className="group flex items-center gap-3 overflow-hidden rounded-md bg-white/10 pr-2 hover:bg-white/20">
            <div className="grid h-14 w-14 shrink-0 place-items-center bg-gradient-to-br from-acc2 to-acc"><Heart size={22} className="fill-white" /></div>
            <span className="truncate text-sm font-bold">Canciones que te gustan</span>
          </Link>
          {quick.map((m) => (
            <div key={m.id} className="group relative flex items-center gap-3 overflow-hidden rounded-md bg-white/10 pr-2 hover:bg-white/20">
              <Link to={`/c/mix/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <Cover seed={m.seed} hue={m.hue} className="h-14 w-14" />
                <span className="truncate text-sm font-bold">{m.name}</span>
              </Link>
              <button onClick={() => play('mix', m.id)} aria-label={`Reproducir ${m.name}`} className="hidden h-9 w-9 place-items-center rounded-full bg-acc text-black opacity-0 shadow-lg transition focus-visible:opacity-100 group-hover:opacity-100 md:grid">
                <Play size={16} className="ml-0.5 fill-black" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {recent.length > 0 && (
        <section className="mb-6 px-2 md:px-4">
          <h2 className="mb-1 px-2 text-xl font-bold md:px-2">Escuchado hace poco</h2>
          {recent.slice(0, 5).map((t, i) => <TrackRow key={t.id} track={t} index={i} list={recent} source="Escuchado hace poco" />)}
        </section>
      )}

      <Shelf title="Hecho para ti">
        {MIXES.map((m) => <Card key={m.id} to={`/c/mix/${m.id}`} seed={m.seed} hue={m.hue} title={m.name} sub={m.description} onPlay={() => play('mix', m.id)} />)}
      </Shelf>
      <Shelf title="Álbumes">
        {ALBUMS.map((a) => <Card key={a.id} to={`/c/album/${a.id}`} seed={a.seed} hue={a.hue} title={a.title} sub={a.artist} onPlay={() => play('album', a.id)} />)}
      </Shelf>
      {s.playlists.length > 0 && (
        <Shelf title="Tus playlists">
          {s.playlists.map((p) => { const c = resolveCollection('playlist', p.id)!; return <Card key={p.id} to={`/c/playlist/${p.id}`} seed={c.seed} hue={c.hue} title={p.name} sub={`${p.trackIds.length} canciones`} onPlay={() => play('playlist', p.id)} /> })}
        </Shelf>
      )}
    </div>
  )
}
