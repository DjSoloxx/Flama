import { useEffect, useState } from 'react'

export interface Song {
  id: string
  title: string
  artist: string
  body: string // ChordPro o acordes sobre letra
  spotifyId?: string
  capo?: number
  transpose?: number
  builtin?: boolean
}

const KEY = 'acorde.songs.v1'
const SAMPLES: Song[] = [
  {
    id: 'amazing-grace', title: 'Amazing Grace', artist: 'Tradicional (dominio público)', builtin: true,
    body: `[Verso 1]
[G]Amazing [G7]grace, how [C]sweet the [G]sound
That saved a [Em]wretch like [D]me
I [G]once was [G7]lost, but [C]now am [G]found
Was [Em]blind but [D]now I [G]see

[Verso 2]
'Twas [G]grace that [G7]taught my [C]heart to [G]fear
And grace my [Em]fears re[D]lieved
How [G]precious [G7]did that [C]grace ap[G]pear
The [Em]hour I [D]first be[G]lieved`,
  },
  {
    id: 'rising-sun', title: 'The House of the Rising Sun', artist: 'Tradicional (dominio público)', builtin: true,
    body: `[Verse 1]
[Am]There is a [C]house in New Or[D]leans
They [F]call the Rising [Am]Sun
And it's [C]been the ruin of [D]many a poor [F]boy
And [Am]God, I [E]know I'm [Am]one

[Verse 2]
My [Am]mother was a [C]tailor[D]
She [F]sewed my new blue [Am]jeans
My [C]father was a gambling [D]man down in [F]New Or[Am]leans`,
  },
  {
    id: 'greensleeves', title: 'Greensleeves', artist: 'Tradicional (dominio público)', builtin: true,
    body: `Am                 C
Alas, my love, you do me wrong
G                  Em
To cast me off discourteously
Am                 C
For I have loved you well and long
G         E       Am
Delighting in your company`,
  },
]

export function loadSongs(): Song[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Song[]
  } catch { /* ignorar */ }
  return SAMPLES
}

export function useSongs() {
  const [songs, setSongs] = useState<Song[]>(loadSongs)
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(songs)) }, [songs])
  return {
    songs,
    save: (s: Song) => setSongs(prev => (prev.some(p => p.id === s.id) ? prev.map(p => (p.id === s.id ? s : p)) : [s, ...prev])),
    remove: (id: string) => setSongs(prev => prev.filter(p => p.id !== id)),
  }
}

export const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)|\[.*?\]|-.*$/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

export function findSong(songs: Song[], title: string, artist: string, spotifyId?: string): Song | undefined {
  return (
    songs.find(s => spotifyId && s.spotifyId === spotifyId) ??
    songs.find(s => norm(s.title) === norm(title) && (norm(s.artist).includes(norm(artist)) || norm(artist).includes(norm(s.artist.split(' (')[0]))))
  )
}

export function useLocal<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => {
    try { const r = localStorage.getItem(key); return r ? (JSON.parse(r) as T) : initial } catch { return initial }
  })
  useEffect(() => { localStorage.setItem(key, JSON.stringify(v)) }, [key, v])
  return [v, setV] as const
}
