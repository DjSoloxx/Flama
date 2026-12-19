import { useRef, useState } from 'react'
import { Heart, Music2, Plus, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import Cover from '../components/Cover'
import TrackRow from '../components/TrackRow'
import { ALBUMS, hash } from '../lib/catalog'
import { importFiles, lib } from '../lib/library'
import { toast, ui } from '../lib/ui'

type Tab = 'all' | 'playlists' | 'albums' | 'imported'
const TABS: [Tab, string][] = [['all', 'Todo'], ['playlists', 'Playlists'], ['albums', 'Álbumes'], ['imported', 'Importadas']]

function Row({ to, cover, title, sub }: { to: string; cover: React.ReactNode; title: string; sub: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-lg p-2 hover:bg-white/5">
      {cover}
      <div className="min-w-0"><div className="truncate font-medium">{title}</div><div className="truncate text-sm text-mut">{sub}</div></div>
    </Link>
  )
}

export default function Library() {
  const [tab, setTab] = useState<Tab>('all')
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const { playlists, liked, imported } = lib.use()

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    const n = await importFiles(files)
    setBusy(false)
    toast(n ? `${n} ${n === 1 ? 'canción importada' : 'canciones importadas'}` : 'No se pudo leer ningún archivo de audio')
    setTab('imported')
  }

  return (
    <div className="px-2 pb-6 md:px-4">
      <div className="flex items-center justify-between px-2 py-4">
        <h1 className="text-2xl font-extrabold">Tu biblioteca</h1>
        <div className="flex gap-1">
          <button onClick={() => input.current?.click()} aria-label="Importar música" className="rounded-full p-2.5 text-mut hover:bg-white/10 hover:text-tx"><Upload size={22} /></button>
          <button onClick={() => ui.set({ newPlaylist: {} })} aria-label="Crear playlist" className="rounded-full p-2.5 text-mut hover:bg-white/10 hover:text-tx"><Plus size={24} /></button>
        </div>
        <input ref={input} type="file" accept="audio/*" multiple hidden onChange={(e) => { void onFiles(e.target.files); e.target.value = '' }} />
      </div>
      <div className="no-bar mb-3 flex gap-2 overflow-x-auto px-2" role="tablist">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === k ? 'bg-white text-black' : 'bg-white/10 hover:bg-white/15'}`}>{l}</button>
        ))}
      </div>

      {busy && <p className="px-2 py-3 text-sm text-mut" role="status">Importando…</p>}

      {(tab === 'all' || tab === 'playlists') && (
        <>
          <Row to="/c/liked/liked" title="Canciones que te gustan" sub={`Playlist · ${liked.length} canciones`}
            cover={<div className="grid h-14 w-14 place-items-center rounded-md bg-gradient-to-br from-acc2 to-acc"><Heart size={22} className="fill-white" /></div>} />
          {playlists.map((p) => <Row key={p.id} to={`/c/playlist/${p.id}`} title={p.name} sub={`Playlist · ${p.trackIds.length} canciones`}
            cover={<Cover seed={hash(p.id) % 100000} hue={hash(p.id) % 360} className="h-14 w-14 rounded-md" />} />)}
          {tab === 'playlists' && !playlists.length && (
            <div className="px-3 py-10 text-center"><p className="font-bold">Crea tu primera playlist</p><p className="mb-4 mt-1 text-sm text-mut">Reúne tus canciones favoritas en un solo sitio.</p>
              <button onClick={() => ui.set({ newPlaylist: {} })} className="rounded-full bg-white px-6 py-2.5 font-bold text-black">Crear playlist</button></div>
          )}
        </>
      )}
      {(tab === 'all' || tab === 'albums') && ALBUMS.map((a) => <Row key={a.id} to={`/c/album/${a.id}`} title={a.title} sub={`Álbum · ${a.artist}`} cover={<Cover seed={a.seed} hue={a.hue} className="h-14 w-14 rounded-md" />} />)}
      {tab === 'imported' && (
        imported.length ? imported.map((t, i) => <TrackRow key={t.id} track={t} index={i} list={imported} source="Importadas" />) : (
          <div className="px-3 py-12 text-center">
            <Music2 size={40} className="mx-auto mb-3 text-mut" />
            <p className="font-bold">Trae tu propia música</p>
            <p className="mx-auto mb-4 mt-1 max-w-xs text-sm text-mut">Importa MP3, M4A, WAV u OGG de tu dispositivo. Se guardan solo en este navegador y suenan sin conexión.</p>
            <button onClick={() => input.current?.click()} className="rounded-full bg-white px-6 py-2.5 font-bold text-black">Importar archivos</button>
          </div>
        )
      )}
    </div>
  )
}
