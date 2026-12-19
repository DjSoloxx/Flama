import { Heart, Home, Library, Plus, Search } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import Cover from './Cover'
import { lib } from '../lib/library'
import { ui } from '../lib/ui'
import { hash } from '../lib/catalog'

const link = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-4 rounded-lg px-3 py-2 text-[15px] font-semibold transition ${isActive ? 'text-tx' : 'text-mut hover:text-tx'}`

export function Logo() {
  return (
    <div className="flex items-center gap-2 px-3 pb-2 pt-1">
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="h-8 w-8 rounded-lg" />
      <span className="text-xl font-extrabold tracking-tight">Sonora</span>
    </div>
  )
}

export function Sidebar() {
  const { playlists, liked } = lib.use()
  return (
    <nav aria-label="Principal" className="hidden w-64 shrink-0 flex-col gap-2 p-2 md:flex">
      <div className="rounded-xl bg-s1 py-3">
        <Logo />
        <NavLink to="/" end className={link}><Home size={22} />Inicio</NavLink>
        <NavLink to="/search" className={link}><Search size={22} />Buscar</NavLink>
      </div>
      <div className="flex min-h-0 flex-1 flex-col rounded-xl bg-s1 pt-2">
        <div className="flex items-center justify-between px-3">
          <NavLink to="/library" className={link}><Library size={22} />Tu biblioteca</NavLink>
          <button onClick={() => ui.set({ newPlaylist: {} })} aria-label="Crear playlist" className="rounded-full p-2 text-mut hover:bg-white/10 hover:text-tx"><Plus size={18} /></button>
        </div>
        <div className="scroll-y flex-1 px-2 pb-2">
          <NavLink to="/c/liked/liked" className="flex items-center gap-3 rounded-lg p-2 hover:bg-white/5">
            <div className="grid h-11 w-11 place-items-center rounded-md bg-gradient-to-br from-acc2 to-acc"><Heart size={18} className="fill-white" /></div>
            <div className="min-w-0"><div className="truncate text-sm font-medium">Canciones que te gustan</div><div className="text-xs text-mut">{liked.length} canciones</div></div>
          </NavLink>
          {playlists.map((p) => (
            <NavLink key={p.id} to={`/c/playlist/${p.id}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-white/5">
              <Cover seed={hash(p.id) % 100000} hue={hash(p.id) % 360} className="h-11 w-11 rounded-md" />
              <div className="min-w-0"><div className="truncate text-sm font-medium">{p.name}</div><div className="text-xs text-mut">Playlist · {p.trackIds.length}</div></div>
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  )
}

export function BottomNav() {
  const item = ({ isActive }: { isActive: boolean }) => `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive ? 'text-tx' : 'text-mut'}`
  return (
    <nav aria-label="Principal" className="safe-b flex border-t border-white/5 bg-bg/95 md:hidden">
      <NavLink to="/" end className={item}><Home size={24} />Inicio</NavLink>
      <NavLink to="/search" className={item}><Search size={24} />Buscar</NavLink>
      <NavLink to="/library" className={item}><Library size={24} />Tu biblioteca</NavLink>
    </nav>
  )
}
