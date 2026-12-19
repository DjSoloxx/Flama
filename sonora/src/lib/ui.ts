import { createStore } from './store'
import type { Track } from './types'

export const ui = createStore<{
  nowPlaying: boolean
  menu: { track: Track; playlistId?: string } | null
  newPlaylist: { trackId?: string } | null
  toast: string | null
}>({ nowPlaying: false, menu: null, newPlaylist: null, toast: null })

let timer: ReturnType<typeof setTimeout> | undefined
export function toast(msg: string) {
  ui.set({ toast: msg })
  clearTimeout(timer)
  timer = setTimeout(() => ui.set({ toast: null }), 2200)
}
