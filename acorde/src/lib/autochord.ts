// Detección de acordes a lo largo de la canción y montaje de la hoja con la letra.
import type { LyricLine } from './lyrics'

export const BUCKET = 500 // ms
export type Votes = Map<number, Record<string, number>>
const store = new Map<string, Votes>() // por canción, se conserva al cambiar de pestaña

export const votesFor = (id: string): Votes => { let v = store.get(id); if (!v) store.set(id, (v = new Map())); return v }
export const clearVotes = (id: string) => store.delete(id)

export function vote(v: Votes, posMs: number, chord: string) {
  const k = Math.floor(posMs / BUCKET)
  const b = v.get(k) ?? {}
  b[chord] = (b[chord] ?? 0) + 1
  v.set(k, b)
}

export interface Seg { t: number; chord: string }

/** Convierte los votos en una lista de cambios de acorde estables (mín. 1 s). */
export function timeline(v: Votes, minMs = 1000): Seg[] {
  if (!v.size) return []
  const keys = [...v.keys()].sort((a, b) => a - b)
  const per: { t: number; chord: string }[] = []
  let prev = ''
  for (let k = keys[0]; k <= keys[keys.length - 1]; k++) {
    const b = v.get(k)
    const best = b ? Object.entries(b).sort((x, y) => y[1] - x[1])[0][0] : prev
    if (best) per.push({ t: k * BUCKET, chord: best }); prev = best
  }
  const endT = per[per.length - 1].t + BUCKET
  let segs: Seg[] = []
  for (const p of per) if (!segs.length || segs[segs.length - 1].chord !== p.chord) segs.push({ ...p })
  // Quita cambios más cortos que minMs
  let changed = true
  while (changed) {
    changed = false
    for (let i = 0; i < segs.length; i++) {
      const end = i + 1 < segs.length ? segs[i + 1].t : endT
      if (end - segs[i].t < minMs && segs.length > 1) {
        segs.splice(i, 1); changed = true; break
      }
    }
    segs = segs.filter((s, i) => i === 0 || s.chord !== segs[i - 1].chord)
  }
  return segs
}

export function coverage(v: Votes, durationMs: number) {
  return Math.min(1, v.size / Math.max(1, durationMs / BUCKET))
}

/** Reparte los acordes sobre cada verso según el momento en que suenan. Devuelve formato ChordPro. */
export function buildSheet(segs: Seg[], lyrics: LyricLine[] | null | undefined, durationMs: number): string {
  if (!segs.length) return ''
  if (!lyrics || !lyrics.length) {
    const chords = segs.map(s => `[${s.chord}]`)
    const rows: string[] = []
    for (let i = 0; i < chords.length; i += 6) rows.push(chords.slice(i, i + 6).join(' '))
    return rows.join('\n')
  }
  const active = (t: number) => { let c = segs[0].chord; for (const s of segs) if (s.t <= t) c = s.chord; return c }
  const out: string[] = []
  let last = ''
  let force = true // la primera frase cantada (o tras un instrumental) muestra su acorde inicial
  const first = lyrics[0].t
  const intro = segs.filter(s => s.t < first)
  if (intro.length) { out.push('[Intro]'); out.push(intro.map(s => `[${s.chord}]`).join(' ')); out.push(''); last = intro[intro.length - 1].chord }
  lyrics.forEach((l, i) => {
    const start = l.t
    const end = i + 1 < lyrics.length ? lyrics[i + 1].t : Math.min(durationMs, start + 5000)
    const span = Math.max(1, end - start)
    const ev: { t: number; chord: string }[] = []
    const a = active(start)
    if (a !== last || (force && l.text)) ev.push({ t: start, chord: a })
    if (l.text) force = false; else force = true
    segs.forEach(s => { if (s.t > start && s.t < end) ev.push(s) })
    if (!l.text) {
      if (ev.length) out.push(ev.map(e => `[${e.chord}]`).join(' '))
      else if (out[out.length - 1] !== '') out.push('')
      if (ev.length) last = ev[ev.length - 1].chord
      return
    }
    const words = l.text
    let row = '', pos = 0
    ev.forEach(e => {
      let idx = Math.round(Math.min(1, ((e.t - start) / span) / 0.85) * words.length)
      if (idx >= words.length) idx = Math.max(0, words.length - 1)
      idx = idx === 0 ? 0 : words.lastIndexOf(' ', idx - 1) + 1
      if (idx < pos) idx = pos
      row += words.slice(pos, idx) + `[${e.chord}]`
      pos = idx
    })
    row += words.slice(pos)
    if (ev.length) last = ev[ev.length - 1].chord
    out.push(row)
  })
  return out.join('\n')
}
