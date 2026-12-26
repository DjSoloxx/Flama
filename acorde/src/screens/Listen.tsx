import { useEffect, useRef, useState } from 'react'
import { chroma, matchChord, openMic } from '../lib/audio'
import { ChordDiagram } from '../ChordDiagram'

export function Listen() {
  const [on, setOn] = useState(false)
  const [err, setErr] = useState('')
  const [cur, setCur] = useState<string | null>(null)
  const [hist, setHist] = useState<string[]>([])
  const h = useRef<Awaited<ReturnType<typeof openMic>> | null>(null)

  useEffect(() => () => h.current?.close(), [])
  useEffect(() => {
    if (!on) return
    let stop = false
    openMic().then(m => {
      h.current = m
      let last: string | null = null, votes = 0
      const smooth = new Array(12).fill(0)
      const tick = () => {
        if (stop) return
        const c = chroma(m.an, m.ctx.sampleRate)
        for (let i = 0; i < 12; i++) smooth[i] = smooth[i] * 0.55 + c[i] * 0.45
        const best = matchChord(smooth)
        const label = best?.label ?? null
        if (label === last) votes++; else { last = label; votes = 1 }
        if (votes === 3 && label) {
          setCur(label)
          setHist(p => (p[0] === label ? p : [label, ...p].slice(0, 24)))
        }
        setTimeout(tick, 120)
      }
      tick()
    }).catch(() => { setErr('No se pudo usar el micrófono. Revisa el permiso del navegador.'); setOn(false) })
    return () => { stop = true; h.current?.close(); h.current = null }
  }, [on])

  return (
    <div className="panel center">
      <h2>Escuchar acordes</h2>
      <p className="muted small">Pon la canción (de Spotify o de donde sea) cerca del micrófono, o toca tú la guitarra. Detecta tríadas y séptimas en directo; funciona mejor con guitarra o piano sin mucha percusión.</p>
      <div className="bigchord">{cur ?? '—'}</div>
      {cur && <ChordDiagram name={cur} size={110} />}
      <button className={'btn ' + (on ? '' : 'primary')} onClick={() => { setErr(''); setOn(!on); if (on) setCur(null) }}>{on ? 'Parar' : 'Empezar a escuchar'}</button>
      {err && <p className="error">{err}</p>}
      {hist.length > 0 && <>
        <div className="muted small">Secuencia detectada (más reciente primero)</div>
        <div className="hist">{hist.map((c, i) => <span key={i}>{c}</span>)}</div>
        <button className="btn" onClick={() => setHist([])}>Borrar secuencia</button>
      </>}
    </div>
  )
}
