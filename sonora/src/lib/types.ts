export type Style = 'lofi' | 'synthwave' | 'ambient' | 'house' | 'chiptune'

export interface Track {
  id: string
  title: string
  artist: string
  album: string
  seed: number
  hue: number
  duration: number // segundos
  source: 'synth' | 'file'
  style?: Style
  bpm?: number
}

export interface Album {
  id: string
  title: string
  artist: string
  style: Style
  hue: number
  seed: number
  trackIds: string[]
}

export interface Mix {
  id: string
  name: string
  description: string
  hue: number
  seed: number
  trackIds: string[]
}

export interface UserPlaylist {
  id: string
  name: string
  trackIds: string[]
  created: number
}

export const fmtTime = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0
  const m = Math.floor(s / 60)
  const r = Math.floor(s % 60)
  return `${m}:${r.toString().padStart(2, '0')}`
}
