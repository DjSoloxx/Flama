import { createStore } from './store'
import { ALBUMS, MIXES, TRACKS, catalogTrack, hash } from './catalog'
import { delBlob, putBlob } from './db'
import type { Track, UserPlaylist } from './types'

interface LibState {
  liked: string[]
  playlists: UserPlaylist[]
  recent: string[]
  imported: Track[]
}

const KEY = 'sonora:v1'
function load(): LibState {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '')
    return { liked: [], playlists: [], recent: [], imported: [], ...s }
  } catch {
    return { liked: [], playlists: [], recent: [], imported: [] }
  }
}

export const lib = createStore<LibState>(load())
lib.subscribe(() => {
  try { localStorage.setItem(KEY, JSON.stringify(lib.get())) } catch { /* cuota */ }
})

export const getTrack = (id: string): Track | undefined =>
  catalogTrack(id) ?? lib.get().imported.find((t) => t.id === id)
export const getTracks = (ids: string[]) => ids.map(getTrack).filter((t): t is Track => !!t)
export const allTracks = () => [...TRACKS, ...lib.get().imported]

const uid = () => Math.random().toString(36).slice(2, 10)

export function toggleLike(id: string) {
  lib.set((s) => ({ liked: s.liked.includes(id) ? s.liked.filter((x) => x !== id) : [id, ...s.liked] }))
}
export function pushRecent(id: string) {
  lib.set((s) => ({ recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 20) }))
}
export function createPlaylist(name: string, trackIds: string[] = []) {
  const id = 'p' + uid()
  lib.set((s) => ({ playlists: [{ id, name: name.trim() || 'Mi playlist', trackIds, created: Date.now() }, ...s.playlists] }))
  return id
}
export function renamePlaylist(id: string, name: string) {
  lib.set((s) => ({ playlists: s.playlists.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name } : p)) }))
}
export function deletePlaylist(id: string) {
  lib.set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) }))
}
export function addToPlaylist(pid: string, trackId: string) {
  let added = false
  lib.set((s) => ({
    playlists: s.playlists.map((p) => {
      if (p.id !== pid || p.trackIds.includes(trackId)) return p
      added = true
      return { ...p, trackIds: [...p.trackIds, trackId] }
    }),
  }))
  return added
}
export function removeFromPlaylist(pid: string, trackId: string) {
  lib.set((s) => ({ playlists: s.playlists.map((p) => (p.id === pid ? { ...p, trackIds: p.trackIds.filter((x) => x !== trackId) } : p)) }))
}

function probeDuration(file: File): Promise<number> {
  return new Promise((res) => {
    const url = URL.createObjectURL(file)
    const a = new Audio()
    const done = (d: number) => { URL.revokeObjectURL(url); res(d) }
    a.preload = 'metadata'
    a.onloadedmetadata = () => done(isFinite(a.duration) ? a.duration : 0)
    a.onerror = () => done(0)
    setTimeout(() => done(0), 5000)
    a.src = url
  })
}

/** Importa archivos de audio del dispositivo. Devuelve cuántos se añadieron. */
export async function importFiles(files: FileList | File[]) {
  const out: Track[] = []
  for (const f of Array.from(files)) {
    if (!f.type.startsWith('audio/') && !/\.(mp3|m4a|aac|wav|ogg|opus|flac)$/i.test(f.name)) continue
    const dur = await probeDuration(f)
    if (!dur) continue
    const base = f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim()
    const [a, t] = base.includes(' - ') ? base.split(' - ', 2) : ['Importada', base]
    const id = 'f' + uid()
    await putBlob(id, f)
    const seed = hash(base) % 100000
    out.push({ id, title: t.trim(), artist: a.trim(), album: 'Importadas', seed, hue: seed % 360, duration: dur, source: 'file' })
  }
  if (out.length) lib.set((s) => ({ imported: [...out, ...s.imported] }))
  return out.length
}
export async function removeImported(id: string) {
  await delBlob(id).catch(() => {})
  lib.set((s) => ({
    imported: s.imported.filter((t) => t.id !== id),
    liked: s.liked.filter((x) => x !== id),
    recent: s.recent.filter((x) => x !== id),
    playlists: s.playlists.map((p) => ({ ...p, trackIds: p.trackIds.filter((x) => x !== id) })),
  }))
}

/* ───────── colecciones (pantalla de detalle) ───────── */
export interface Collection {
  kind: 'mix' | 'album' | 'artist' | 'liked' | 'playlist' | 'imported'
  id: string
  label: string
  title: string
  subtitle: string
  hue: number
  seed: number
  tracks: Track[]
  editable?: boolean
}

export function resolveCollection(kind: string, id: string, s: LibState = lib.get()): Collection | null {
  const ids = (xs: string[]) => xs.map((x) => getTrack(x) ?? s.imported.find((t) => t.id === x)).filter((t): t is Track => !!t)
  if (kind === 'mix') {
    const m = MIXES.find((x) => x.id === id)
    return m ? { kind, id, label: 'Mix', title: m.name, subtitle: m.description, hue: m.hue, seed: m.seed, tracks: ids(m.trackIds) } : null
  }
  if (kind === 'album') {
    const a = ALBUMS.find((x) => x.id === id)
    return a ? { kind, id, label: 'Álbum', title: a.title, subtitle: a.artist, hue: a.hue, seed: a.seed, tracks: ids(a.trackIds) } : null
  }
  if (kind === 'artist') {
    const tr = TRACKS.filter((t) => t.artist === id)
    const al = ALBUMS.find((a) => a.artist === id)
    return tr.length ? { kind, id, label: 'Artista', title: id, subtitle: '', hue: al?.hue ?? 0, seed: hash(id) % 100000, tracks: tr } : null
  }
  if (kind === 'liked') {
    return { kind, id: 'liked', label: 'Playlist', title: 'Canciones que te gustan', subtitle: '', hue: 345, seed: 5, tracks: ids(s.liked) }
  }
  if (kind === 'imported') {
    return { kind, id: 'imported', label: 'Tu música', title: 'Importadas', subtitle: 'Archivos de tu dispositivo', hue: 210, seed: 9, tracks: s.imported }
  }
  if (kind === 'playlist') {
    const p = s.playlists.find((x) => x.id === id)
    return p ? { kind, id, label: 'Playlist', title: p.name, subtitle: '', hue: hash(p.id) % 360, seed: hash(p.id) % 100000, tracks: ids(p.trackIds), editable: true } : null
  }
  return null
}
