import { useEffect, useMemo, useRef, useState } from 'react'
import { parseSong, songChords, transposeChord } from './lib/chords'
import type { Song } from './lib/store'
import type { Playback } from './lib/spotify'
import { ChordDiagram } from './ChordDiagram'

interface Props { song: Song; pb?: Playback | null; onChange: (s: Song) => void; onEdit: () => void }

export function SongView({ song, pb, onChange, onEdit }: Props) {
  const [auto, setAuto] = useState(true)
  const [offset, setOffset] = useState(0) // ajuste fino del auto‑scroll (0‑100 %)
  const [big, setBig] = useState(false)
  const [pick, setPick] = useState<string | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const shift = (song.transpose ?? 0) - (song.capo ?? 0)
  const lines = useMemo(() => parseSong(song.body), [song.body])
  const shown = (c: string) => transposeChord(c, shift)
  const chords = useMemo(() => songChords(lines).map(shown), [lines, shift]) // eslint-disable-line react-hooks/exhaustive-deps

  // Progreso interpolado entre sondeos para un scroll suave
  const [now, setNow] = useState(Date.now())
  useEffect(() => { if (!pb?.playing) return; const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t) }, [pb?.playing])
  useEffect(() => {
    if (!auto || !pb || !box.current) return
    const pos = pb.progressMs + (pb.playing ? now - pb.at : 0)
    const frac = Math.min(1, Math.max(0, pos / pb.durationMs + (offset - 50) / 400))
    const el = box.current
    el.scrollTo({ top: frac * (el.scrollHeight - el.clientHeight), behavior: 'smooth' })
  }, [now, pb, auto, offset])

  const set = (p: Partial<Song>) => onChange({ ...song, ...p })

  return (
    <div className="songview">
      <div className="toolbar">
        <div className="stepper"><span>Tono</span>
          <button onClick={() => set({ transpose: (song.transpose ?? 0) - 1 })}>−</button>
          <b>{(song.transpose ?? 0) > 0 ? '+' : ''}{song.transpose ?? 0}</b>
          <button onClick={() => set({ transpose: (song.transpose ?? 0) + 1 })}>+</button></div>
        <div className="stepper"><span>Cejilla</span>
          <button onClick={() => set({ capo: Math.max(0, (song.capo ?? 0) - 1) })}>−</button>
          <b>{song.capo ?? 0}</b>
          <button onClick={() => set({ capo: Math.min(11, (song.capo ?? 0) + 1) })}>+</button></div>
        <button className={'pill' + (big ? ' on' : '')} onClick={() => setBig(!big)}>Aa</button>
        {pb && <button className={'pill' + (auto ? ' on' : '')} onClick={() => setAuto(!auto)}>Auto‑scroll</button>}
        <button className="pill" onClick={onEdit}>Editar</button>
      </div>

      <div className="diagrams">{chords.map(c => <ChordDiagram key={c} name={c} onClick={() => setPick(c)} />)}</div>
      {pick && <div className="toast" onClick={() => setPick(null)}>Toca el acorde <b>{pick}</b> — pulsa para cerrar</div>}

      <div ref={box} className={'sheet' + (big ? ' big' : '')} onTouchStart={() => setAuto(false)} onWheel={() => setAuto(false)}>
        {lines.map((l, i) =>
          l.kind === 'blank' ? <div key={i} className="blank" />
            : l.kind === 'section' ? <div key={i} className="section">{l.label}</div>
              : <div key={i} className="lyric">{l.segs.map((s, k) => (
                <span key={k} className="seg">
                  <span className="chord">{s.chord ? shown(s.chord) : '\u00a0'}</span>
                  <span className="txt">{s.text || '\u00a0'}</span>
                </span>))}</div>)}
      </div>
      {pb && auto && (
        <label className="offset">Adelantar / retrasar
          <input type="range" min={0} max={100} value={offset} onChange={e => setOffset(+e.target.value)} />
        </label>)}
    </div>
  )
}
