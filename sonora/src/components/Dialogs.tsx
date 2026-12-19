import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Heart, ListEnd, ListPlus, ListStart, Plus, Trash2, User, Disc3, MinusCircle } from 'lucide-react'
import Cover from './Cover'
import { addToPlaylist, createPlaylist, lib, removeFromPlaylist, removeImported, toggleLike } from '../lib/library'
import { enqueue, playNext } from '../lib/player'
import { toast, ui } from '../lib/ui'
import { albumOf, hash } from '../lib/catalog'

function Sheet({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}
        className="anim-up safe-b max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-s2 p-2 md:max-w-sm md:rounded-2xl">
        {children}
      </div>
    </div>
  )
}

const Item = ({ icon: I, children, onClick, danger = false }: { icon: typeof Heart; children: React.ReactNode; onClick: () => void; danger?: boolean }) => (
  <button onClick={onClick} className={`flex w-full items-center gap-4 rounded-lg px-3 py-3 text-left text-[15px] hover:bg-white/5 ${danger ? 'text-red-400' : ''}`}>
    <I size={20} className={danger ? '' : 'text-mut'} />{children}
  </button>
)

export function TrackMenu() {
  const { menu } = ui.use()
  const { liked, playlists } = lib.use()
  const nav = useNavigate()
  const [view, setView] = useState<'main' | 'pl'>('main')
  useEffect(() => setView('main'), [menu])
  if (!menu) return null
  const { track: t, playlistId } = menu
  const close = () => ui.set({ menu: null })
  const al = albumOf(t)
  const isLiked = liked.includes(t.id)
  return (
    <Sheet onClose={close} label={`Opciones de ${t.title}`}>
      <div className="flex items-center gap-3 border-b border-white/10 p-3">
        <Cover seed={t.seed} hue={t.hue} className="h-12 w-12 rounded-md" />
        <div className="min-w-0"><div className="truncate font-semibold">{t.title}</div><div className="truncate text-sm text-mut">{t.artist}</div></div>
      </div>
      {view === 'main' ? (
        <div className="py-1">
          <Item icon={Heart} onClick={() => { toggleLike(t.id); toast(isLiked ? 'Quitada de favoritas' : 'Añadida a favoritas'); close() }}>{isLiked ? 'Quitar de favoritas' : 'Añadir a favoritas'}</Item>
          <Item icon={ListPlus} onClick={() => setView('pl')}>Añadir a playlist</Item>
          <Item icon={ListStart} onClick={() => { playNext(t); toast('Sonará a continuación'); close() }}>Reproducir a continuación</Item>
          <Item icon={ListEnd} onClick={() => { enqueue(t); toast('Añadida a la cola'); close() }}>Añadir a la cola</Item>
          {al && <Item icon={Disc3} onClick={() => { close(); ui.set({ nowPlaying: false }); nav(`/c/album/${al.id}`) }}>Ir al álbum</Item>}
          {t.source === 'synth' && <Item icon={User} onClick={() => { close(); ui.set({ nowPlaying: false }); nav(`/c/artist/${encodeURIComponent(t.artist)}`) }}>Ir al artista</Item>}
          {playlistId && <Item icon={MinusCircle} onClick={() => { removeFromPlaylist(playlistId, t.id); toast('Quitada de la playlist'); close() }}>Quitar de esta playlist</Item>}
          {t.source === 'file' && <Item icon={Trash2} danger onClick={() => { void removeImported(t.id); toast('Eliminada de tu dispositivo'); close() }}>Eliminar archivo</Item>}
        </div>
      ) : (
        <div className="py-1">
          <Item icon={Plus} onClick={() => { close(); ui.set({ newPlaylist: { trackId: t.id } }) }}>Nueva playlist</Item>
          {playlists.map((p) => (
            <button key={p.id} onClick={() => { toast(addToPlaylist(p.id, t.id) ? `Añadida a ${p.name}` : 'Ya estaba en esa playlist'); close() }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-white/5">
              <Cover seed={hash(p.id) % 100000} hue={hash(p.id) % 360} className="h-10 w-10 rounded-md" />
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
              {p.trackIds.includes(t.id) && <Check size={18} className="text-acc" />}
            </button>
          ))}
          {!playlists.length && <p className="px-3 py-2 text-sm text-mut">Aún no tienes playlists.</p>}
        </div>
      )}
    </Sheet>
  )
}

export function NewPlaylistDialog() {
  const { newPlaylist } = ui.use()
  const [name, setName] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  const nav = useNavigate()
  useEffect(() => { if (newPlaylist) { setName(''); setTimeout(() => ref.current?.focus(), 50) } }, [newPlaylist])
  if (!newPlaylist) return null
  const close = () => ui.set({ newPlaylist: null })
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const id = createPlaylist(name || 'Mi playlist', newPlaylist.trackId ? [newPlaylist.trackId] : [])
    close()
    toast('Playlist creada')
    if (!newPlaylist.trackId) nav(`/c/playlist/${id}`)
  }
  return (
    <Sheet onClose={close} label="Nueva playlist">
      <form onSubmit={submit} className="space-y-4 p-4">
        <h2 className="text-lg font-bold">Ponle nombre a tu playlist</h2>
        <input ref={ref} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Mi playlist n.º 1" aria-label="Nombre de la playlist"
          className="w-full rounded-lg bg-s3 px-4 py-3 outline-none ring-white/40 focus:ring-2" />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} className="rounded-full px-5 py-2.5 font-semibold text-mut hover:text-tx">Cancelar</button>
          <button className="rounded-full bg-white px-6 py-2.5 font-bold text-black">Crear</button>
        </div>
      </form>
    </Sheet>
  )
}

export function Toast() {
  const { toast: m } = ui.use()
  if (!m) return null
  return <div role="status" className="anim-fade fixed inset-x-0 bottom-36 z-[60] mx-auto w-fit max-w-[90vw] rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black shadow-xl md:bottom-28">{m}</div>
}
