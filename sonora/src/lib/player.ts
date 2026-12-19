import { createStore } from './store'
import { engine } from './engine'
import { pushRecent } from './library'
import type { Track } from './types'
import { mulberry32 } from './synth'

export type Repeat = 'off' | 'all' | 'one'
interface PState {
  queue: Track[]
  index: number
  playing: boolean
  shuffle: boolean
  repeat: Repeat
  volume: number
  muted: boolean
  source: string
  error: string | null
}

const saved = (() => {
  try { return JSON.parse(localStorage.getItem('sonora:player') ?? '{}') } catch { return {} }
})()

export const player = createStore<PState>({
  queue: [], index: -1, playing: false,
  shuffle: !!saved.shuffle, repeat: saved.repeat ?? 'off',
  volume: typeof saved.volume === 'number' ? saved.volume : 0.8, muted: false,
  source: '', error: null,
})
engine.setVolume(player.get().volume)

let base: Track[] = [] // orden original (para desactivar el aleatorio)
const persist = () => {
  const { shuffle, repeat, volume } = player.get()
  try { localStorage.setItem('sonora:player', JSON.stringify({ shuffle, repeat, volume })) } catch { /* */ }
}
export const current = () => { const s = player.get(); return s.queue[s.index] ?? null }

const shuffled = <T,>(xs: T[]) => {
  const a = [...xs]
  const r = mulberry32(Date.now() & 0xffff)
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

async function startCurrent(at = 0) {
  const t = current()
  if (!t) return
  player.set({ playing: true, error: null })
  pushRecent(t.id)
  syncMedia()
  try {
    await engine.load(t, at)
  } catch (e) {
    player.set({ playing: false, error: e instanceof Error ? e.message : 'No se pudo reproducir' })
  }
}

export function playTracks(tracks: Track[], start = 0, source = '') {
  if (!tracks.length) return
  base = tracks
  const s = player.get()
  let queue = tracks
  let index = start
  if (s.shuffle) {
    const first = tracks[start]
    queue = [first, ...shuffled(tracks.filter((_, i) => i !== start))]
    index = 0
  }
  player.set({ queue, index, source })
  void startCurrent()
}
/** Reproduce una colección en modo aleatorio sin cambiar el ajuste global. */
export function playShuffled(tracks: Track[], source = '') {
  if (!tracks.length) return
  player.set({ shuffle: true })
  persist()
  playTracks(tracks, Math.floor(Math.random() * tracks.length), source)
}

export function togglePlay() {
  const s = player.get()
  if (!current()) return
  if (s.playing) { engine.pause(); player.set({ playing: false }) }
  else { player.set({ playing: true }); void engine.play() }
}

export function next(auto = false) {
  const s = player.get()
  if (!s.queue.length) return
  if (auto && s.repeat === 'one') { engine.seek(0); void engine.play(); return }
  if (s.index + 1 < s.queue.length) { player.set({ index: s.index + 1 }); void startCurrent() }
  else if (s.repeat === 'all') { player.set({ index: 0 }); void startCurrent() }
  else if (auto) { engine.pause(); engine.seek(0); player.set({ playing: false }) }
}
export function prev() {
  const s = player.get()
  if (engine.position() > 3 || s.index === 0) { engine.seek(0); return }
  player.set({ index: s.index - 1 })
  void startCurrent()
}
export function seek(t: number) { engine.seek(t) }
export function jumpTo(i: number) { player.set({ index: i }); void startCurrent() }

export function toggleShuffle() {
  const s = player.get()
  const cur = current()
  if (!s.shuffle) {
    if (cur) player.set({ shuffle: true, queue: [cur, ...shuffled(s.queue.filter((t) => t.id !== cur.id))], index: 0 })
    else player.set({ shuffle: true })
  } else {
    const orig = base.length ? base : s.queue
    const i = cur ? orig.findIndex((t) => t.id === cur.id) : -1
    if (i >= 0) player.set({ shuffle: false, queue: orig, index: i })
    else player.set({ shuffle: false })
  }
  persist()
}
export function cycleRepeat() {
  const o: Repeat[] = ['off', 'all', 'one']
  player.set((s) => ({ repeat: o[(o.indexOf(s.repeat) + 1) % 3] }))
  persist()
}
export function setVolume(v: number) {
  player.set({ volume: v, muted: false })
  engine.setVolume(v)
  persist()
}
export function toggleMute() {
  const s = player.get()
  engine.setVolume(s.muted ? s.volume : 0)
  player.set({ muted: !s.muted })
}

export function playNext(t: Track) {
  const s = player.get()
  if (!s.queue.length) return playTracks([t], 0, 'Cola')
  const q = [...s.queue]
  q.splice(s.index + 1, 0, t)
  player.set({ queue: q })
}
export function enqueue(t: Track) {
  const s = player.get()
  if (!s.queue.length) return playTracks([t], 0, 'Cola')
  player.set({ queue: [...s.queue, t] })
}
export function removeFromQueue(i: number) {
  const s = player.get()
  if (i === s.index) return
  const q = s.queue.filter((_, k) => k !== i)
  player.set({ queue: q, index: i < s.index ? s.index - 1 : s.index })
}

engine.onEnded = () => next(true)

/* ───────── Media Session (pantalla de bloqueo / auriculares) ───────── */
function syncMedia() {
  if (!('mediaSession' in navigator)) return
  const t = current()
  if (!t) return
  navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album })
}
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession
  const h = (a: MediaSessionAction, f: MediaSessionActionHandler) => { try { ms.setActionHandler(a, f) } catch { /* */ } }
  h('play', () => { if (!player.get().playing) togglePlay() })
  h('pause', () => { if (player.get().playing) togglePlay() })
  h('nexttrack', () => next())
  h('previoustrack', () => prev())
  h('seekto', (d) => { if (d.seekTime != null) seek(d.seekTime) })
}
player.subscribe(() => {
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = player.get().playing ? 'playing' : 'paused'
})
