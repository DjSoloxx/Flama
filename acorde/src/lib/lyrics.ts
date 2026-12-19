// Letras sincronizadas desde LRCLIB (API pública y gratuita, sin clave).
export interface LyricLine { t: number; text: string }

export async function fetchLyrics(title: string, artist: string, durationMs: number): Promise<LyricLine[] | null> {
  const p = new URLSearchParams({ track_name: title, artist_name: artist.split(',')[0], duration: String(Math.round(durationMs / 1000)) })
  try {
    let r = await fetch('https://lrclib.net/api/get?' + p)
    if (!r.ok) {
      const s = await fetch('https://lrclib.net/api/search?' + new URLSearchParams({ track_name: title, artist_name: artist.split(',')[0] }))
      const arr = s.ok ? await s.json() : []
      const hit = arr.find((x: { syncedLyrics?: string }) => x.syncedLyrics)
      if (!hit) return null
      return parseLrc(hit.syncedLyrics)
    }
    const j = await r.json()
    return j.syncedLyrics ? parseLrc(j.syncedLyrics) : null
  } catch { return null }
}

export function parseLrc(s: string): LyricLine[] {
  const out: LyricLine[] = []
  for (const row of s.split('\n')) {
    const m = /^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/.exec(row.trim())
    if (m) out.push({ t: (+m[1] * 60 + +m[2]) * 1000, text: m[3].trim() })
  }
  return out
}
