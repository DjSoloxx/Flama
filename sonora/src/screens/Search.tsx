import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search as SearchIcon, X } from 'lucide-react'
import { Card } from '../components/Cards'
import TrackRow from '../components/TrackRow'
import { ALBUMS, MIXES, STYLE_INFO, artistsList } from '../lib/catalog'
import { allTracks, lib } from '../lib/library'
import { playTracks } from '../lib/player'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export default function Search() {
  const [q, setQ] = useState('')
  const imported = lib.use().imported
  const query = norm(q.trim())
  const res = useMemo(() => {
    if (!query) return null
    const tracks = allTracks().filter((t) => norm(`${t.title} ${t.artist} ${t.album}`).includes(query))
    const albums = ALBUMS.filter((a) => norm(`${a.title} ${a.artist}`).includes(query))
    const artists = artistsList().filter((a) => norm(a.name).includes(query))
    return { tracks, albums, artists }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, imported])

  return (
    <div className="pb-6">
      <div className="sticky top-0 z-10 bg-bg/95 px-4 py-4 backdrop-blur md:px-6">
        <h1 className="mb-3 text-2xl font-extrabold md:hidden">Buscar</h1>
        <div className="relative">
          <SearchIcon size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-bg" />
          <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="¿Qué quieres escuchar?" aria-label="Buscar canciones, álbumes o artistas"
            className="w-full rounded-full bg-white py-3 pl-12 pr-11 font-medium text-black outline-none placeholder:text-black/50 focus:ring-4 focus:ring-white/30 md:max-w-md [&::-webkit-search-cancel-button]:hidden" />
          {q && <button onClick={() => setQ('')} aria-label="Borrar búsqueda" className="absolute left-auto right-3 top-1/2 -translate-y-1/2 p-1 text-black md:right-auto md:left-[calc(28rem-2.5rem)]"><X size={18} /></button>}
        </div>
      </div>

      {!res ? (
        <section className="px-4 md:px-6">
          <h2 className="mb-3 text-xl font-bold">Explorar todo</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {(Object.keys(STYLE_INFO) as (keyof typeof STYLE_INFO)[]).map((k) => (
              <Link key={k} to={`/c/mix/${k}`} className="relative h-28 overflow-hidden rounded-xl p-3 text-lg font-bold shadow-lg" style={{ background: `linear-gradient(135deg, hsl(${STYLE_INFO[k].hue} 70% 45%), hsl(${STYLE_INFO[k].hue + 40} 60% 28%))` }}>
                {STYLE_INFO[k].name}
                <span className="absolute -bottom-4 -right-4 h-20 w-20 rotate-12 rounded-lg bg-black/20" />
              </Link>
            ))}
            {MIXES.slice(5).map((m) => (
              <Link key={m.id} to={`/c/mix/${m.id}`} className="relative h-28 overflow-hidden rounded-xl p-3 text-lg font-bold shadow-lg" style={{ background: `linear-gradient(135deg, hsl(${m.hue} 70% 45%), hsl(${m.hue + 40} 60% 28%))` }}>
                {m.name}<span className="absolute -bottom-4 -right-4 h-20 w-20 rotate-12 rounded-lg bg-black/20" />
              </Link>
            ))}
            <Link to="/library" className="relative h-28 overflow-hidden rounded-xl bg-gradient-to-br from-s3 to-s1 p-3 text-lg font-bold shadow-lg">Tu música importada</Link>
          </div>
        </section>
      ) : !res.tracks.length && !res.albums.length && !res.artists.length ? (
        <div className="px-6 py-16 text-center">
          <p className="text-lg font-bold">No hay resultados para «{q}»</p>
          <p className="mt-1 text-mut">Prueba con otro título, artista o álbum.</p>
        </div>
      ) : (
        <div className="px-2 md:px-4">
          {res.tracks.length > 0 && (
            <section className="mb-6">
              <h2 className="mb-1 px-2 text-xl font-bold">Canciones</h2>
              {res.tracks.slice(0, 8).map((t, i) => <TrackRow key={t.id} track={t} index={i} list={res.tracks} source={`Búsqueda: ${q}`} />)}
            </section>
          )}
          {res.artists.length > 0 && (
            <section className="mb-6"><h2 className="mb-1 px-2 text-xl font-bold">Artistas</h2>
              <div className="no-bar flex overflow-x-auto">{res.artists.map((a) => <Card key={a.name} round to={`/c/artist/${encodeURIComponent(a.name)}`} seed={a.seed} hue={a.hue} title={a.name} sub="Artista" />)}</div></section>
          )}
          {res.albums.length > 0 && (
            <section className="mb-6"><h2 className="mb-1 px-2 text-xl font-bold">Álbumes</h2>
              <div className="no-bar flex overflow-x-auto">{res.albums.map((a) => <Card key={a.id} to={`/c/album/${a.id}`} seed={a.seed} hue={a.hue} title={a.title} sub={a.artist} />)}</div></section>
          )}
        </div>
      )}
    </div>
  )
}
