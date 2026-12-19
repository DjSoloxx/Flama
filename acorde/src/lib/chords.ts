// Teoría básica de acordes: parseo, transposición y digitaciones para diagramas.
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
const BASE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

export interface Chord { root: number; quality: string; bass?: number; flat: boolean }

export function noteIndex(n: string): number | null {
  const m = /^([A-G])([#b]?)$/.exec(n)
  if (!m) return null
  return (BASE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12
}

const QUALITY = /^(m|min|-|maj7|maj9|maj|M7|M|7|m7|min7|m6|6|9|m9|11|13|sus2|sus4|sus|dim7|dim|aug|\+|add9|add11|5|7sus4|m7b5|°|ø)?(?:[0-9]*)?(?:\(.*\))?$/

export function parseChord(s: string): Chord | null {
  const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(s.trim())
  if (!m) return null
  if (!QUALITY.test(m[3])) return null
  const root = noteIndex(m[1] + m[2])!
  const bass = m[4] ? noteIndex(m[4]) ?? undefined : undefined
  return { root, quality: m[3], bass, flat: m[2] === 'b' || (!m[2] && ['F'].includes(m[1])) }
}

export function chordName(c: Chord, preferFlat = c.flat): string {
  const names = preferFlat ? FLAT : SHARP
  return names[c.root] + c.quality + (c.bass !== undefined ? '/' + names[c.bass] : '')
}

export function transposeChord(s: string, semis: number, preferFlat?: boolean): string {
  const c = parseChord(s)
  if (!c) return s
  const t: Chord = { ...c, root: (c.root + semis + 120) % 12, bass: c.bass !== undefined ? (c.bass + semis + 120) % 12 : undefined }
  return chordName(t, preferFlat ?? c.flat)
}

/** Familia del acorde a partir de la calidad, para elegir digitación. */
function family(q: string): string {
  if (/^(m7b5|ø)/.test(q)) return 'dim'
  if (/^(dim|°)/.test(q)) return 'dim'
  if (/^(aug|\+)/.test(q)) return 'maj'
  if (/^(maj7|maj9|M7)/.test(q)) return 'maj7'
  if (/^(m7|min7|m9)/.test(q)) return 'm7'
  if (/^(m|min|-)(?!aj)/.test(q)) return 'm'
  if (/^sus2/.test(q)) return 'sus2'
  if (/^(sus4|sus|7sus4)/.test(q)) return 'sus4'
  if (/^(7|9|11|13)/.test(q)) return '7'
  return 'maj'
}

export type Frets = number[] // 6 cuerdas (grave→aguda); -1 = no tocar, 0 = al aire

const E_SHAPE: Record<string, Frets> = {
  maj: [0, 2, 2, 1, 0, 0], m: [0, 2, 2, 0, 0, 0], '7': [0, 2, 0, 1, 0, 0], m7: [0, 2, 0, 0, 0, 0],
  maj7: [0, 2, 1, 1, 0, 0], sus4: [0, 2, 2, 2, 0, 0], sus2: [0, 2, 4, 4, 0, 0], dim: [0, 1, 2, 0, -1, -1],
}
const A_SHAPE: Record<string, Frets> = {
  maj: [-1, 0, 2, 2, 2, 0], m: [-1, 0, 2, 2, 1, 0], '7': [-1, 0, 2, 0, 2, 0], m7: [-1, 0, 2, 0, 1, 0],
  maj7: [-1, 0, 2, 1, 2, 0], sus4: [-1, 0, 2, 2, 3, 0], sus2: [-1, 0, 2, 2, 0, 0], dim: [-1, 0, 1, 2, 1, -1],
}
// Digitaciones abiertas habituales (clave: raíz + familia)
const OPEN: Record<string, Frets> = {
  'C maj': [-1, 3, 2, 0, 1, 0], 'C 7': [-1, 3, 2, 3, 1, 0], 'C maj7': [-1, 3, 2, 0, 0, 0],
  'D maj': [-1, -1, 0, 2, 3, 2], 'D m': [-1, -1, 0, 2, 3, 1], 'D 7': [-1, -1, 0, 2, 1, 2],
  'D m7': [-1, -1, 0, 2, 1, 1], 'D maj7': [-1, -1, 0, 2, 2, 2], 'D sus4': [-1, -1, 0, 2, 3, 3], 'D sus2': [-1, -1, 0, 2, 3, 0],
  'G maj': [3, 2, 0, 0, 0, 3], 'G 7': [3, 2, 0, 0, 0, 1], 'G maj7': [3, 2, 0, 0, 0, 2], 'G m': [3, 1, 0, 0, 3, 3],
  'F maj': [1, 3, 3, 2, 1, 1], 'F maj7': [-1, -1, 3, 2, 1, 0], 'B 7': [-1, 2, 1, 2, 0, 2],
  'E m': [0, 2, 2, 0, 0, 0], 'A m': [-1, 0, 2, 2, 1, 0],
}

export interface Shape { frets: Frets; base: number } // base = traste inicial mostrado

export function shapeFor(name: string): Shape | null {
  const c = parseChord(name)
  if (!c) return null
  const fam = family(c.quality)
  const rootName = SHARP[c.root].replace('#', '')
  const key = `${rootName} ${fam}`
  if (!SHARP[c.root].includes('#') && OPEN[key]) return normalize(OPEN[key])
  const eFret = (c.root - 4 + 12) % 12
  const aFret = (c.root - 9 + 12) % 12
  const e = E_SHAPE[fam], a = A_SHAPE[fam]
  const useA = a && (!e || (aFret < eFret && aFret >= 0) || (aFret <= 5 && eFret > 5))
  const tpl = useA ? a : e ?? a
  const f = useA ? aFret : eFret
  const frets = tpl.map(x => (x < 0 ? -1 : x + f))
  return normalize(frets)
}

function normalize(frets: Frets): Shape {
  const played = frets.filter(x => x > 0)
  const min = played.length ? Math.min(...played) : 1
  const max = played.length ? Math.max(...played) : 1
  const base = max <= 4 ? 1 : min
  return { frets, base }
}

// ---------- Formato de canción ----------
export interface Segment { chord?: string; text: string }
export interface Line { kind: 'lyric' | 'section' | 'blank'; segs: Segment[]; label?: string }

const CHORD_TOKEN = /^[A-G][#b]?[^\s/]*(?:\/[A-G][#b]?)?$/

function isChordLine(s: string): boolean {
  const toks = s.trim().split(/\s+/).filter(Boolean)
  return toks.length > 0 && toks.every(t => CHORD_TOKEN.test(t) && !!parseChord(t.replace(/[()]/g, '')))
}

/** Acepta ChordPro ([Am]texto) o el formato "acordes encima de la letra". */
export function parseSong(src: string): Line[] {
  const rows = src.replace(/\r/g, '').split('\n')
  const out: Line[] = []
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const sec = /^\s*\[((?:Intro|Verse|Verso|Chorus|Estribillo|Coro|Bridge|Puente|Outro|Final|Solo|Pre-?chorus|Interludio)[^\]]*)\]\s*$/i.exec(row)
      ?? /^\s*\{(?:start_of_|so)?(chorus|verse|bridge|c|v)[^}]*\}\s*$/i.exec(row)
    if (sec) { out.push({ kind: 'section', segs: [], label: sec[1] }); continue }
    if (/^\s*\{.*\}\s*$/.test(row)) continue
    if (!row.trim()) { out.push({ kind: 'blank', segs: [] }); continue }
    if (/\[[A-G][^\]]*\]/.test(row)) { out.push({ kind: 'lyric', segs: parseInline(row) }); continue }
    if (isChordLine(row)) {
      const next = rows[i + 1]
      const hasLyric = next !== undefined && next.trim() && !isChordLine(next) && !/\[[A-G][^\]]*\]/.test(next)
      out.push({ kind: 'lyric', segs: mergeAbove(row, hasLyric ? next : '') })
      if (hasLyric) i++
      continue
    }
    out.push({ kind: 'lyric', segs: [{ text: row }] })
  }
  return out
}

function parseInline(row: string): Segment[] {
  const segs: Segment[] = []
  const re = /\[([^\]]+)\]/g
  let last = 0
  let pending: string | undefined
  let m: RegExpExecArray | null
  const first = row.slice(0, row.search(/\[/))
  if (first) segs.push({ text: first })
  last = first.length
  while ((m = re.exec(row))) {
    if (pending !== undefined || m.index > last) {
      segs.push({ chord: pending, text: row.slice(last, m.index) })
    }
    pending = m[1]
    last = m.index + m[0].length
  }
  segs.push({ chord: pending, text: row.slice(last) })
  return segs.filter(s => s.chord || s.text)
}

function mergeAbove(chords: string, lyric: string): Segment[] {
  const pos: { i: number; c: string }[] = []
  const re = /\S+/g
  let m: RegExpExecArray | null
  while ((m = re.exec(chords))) pos.push({ i: m.index, c: m[0].replace(/[()]/g, '') })
  if (!lyric) return pos.map(p => ({ chord: p.c, text: ' ' }))
  const segs: Segment[] = []
  if (pos[0].i > 0) segs.push({ text: lyric.slice(0, pos[0].i) })
  pos.forEach((p, k) => {
    const end = k + 1 < pos.length ? pos[k + 1].i : lyric.length
    segs.push({ chord: p.c, text: lyric.slice(p.i, Math.max(end, p.i + 1)) || ' ' })
  })
  if (pos[pos.length - 1].i >= lyric.length) segs[segs.length - 1].text = ' '
  return segs
}

export function songChords(lines: Line[]): string[] {
  const set = new Set<string>()
  lines.forEach(l => l.segs.forEach(s => s.chord && set.add(s.chord)))
  return [...set]
}
