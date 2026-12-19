import { useEffect, useRef, useState } from 'react'
import { detectPitch, freqToNote, openMic, STRINGS } from '../lib/audio'

export function Tuner() {
  const [on, setOn] = useState(false)
  const [err, setErr] = useState('')
  const [hz, setHz] = useState(-1)
  const handle = useRef<Awaited<ReturnType<typeof openMic>> | null>(null)

  useEffect(() => () => handle.current?.close(), [])
  useEffect(() => {
    if (!on) return
    let stop = false
    openMic().then(h => {
      handle.current = h
      const buf = new Float32Array(h.an.fftSize / 2)
      const tick = () => {
        if (stop) return
        h.an.getFloatTimeDomainData(buf)
        const f = detectPitch(buf, h.ctx.sampleRate)
        setHz(prev => (f < 0 ? -1 : prev < 0 ? f : prev * 0.5 + f * 0.5))
        setTimeout(tick, 80)
      }
      tick()
    }).catch(() => { setErr('No se pudo usar el micrófono. Revisa el permiso del navegador.'); setOn(false) })
    return () => { stop = true; handle.current?.close(); handle.current = null }
  }, [on])

  const note = hz > 0 ? freqToNote(hz) : null
  const target = hz > 0 ? STRINGS.reduce((a, b) => (Math.abs(Math.log2(hz / b.f)) < Math.abs(Math.log2(hz / a.f)) ? b : a)) : null
  const centsToString = target ? Math.round(1200 * Math.log2(hz / target.f)) : 0
  const ok = target && Math.abs(centsToString) <= 5
  const needle = Math.max(-50, Math.min(50, centsToString))

  return (
    <div className="panel center">
      <h2>Afinador</h2>
      <div className={'tuner-note' + (ok ? ' ok' : '')}>{note ? note.name : '—'}<small>{note ? note.oct : ''}</small></div>
      <div className="meter">
        <div className="zero" />
        <div className="needle" style={{ left: `${50 + needle}%` }} />
      </div>
      <div className="muted">{target ? `${centsToString > 0 ? '+' : ''}${centsToString} cents · cuerda ${target.name}${target.oct} (${target.f.toFixed(1)} Hz)` : on ? 'Toca una cuerda…' : 'Pulsa para empezar'}</div>
      <div className="strings">{STRINGS.map((s, i) => <span key={i} className={target === s ? 'on' : ''}>{s.name}</span>)}</div>
      <button className={'btn ' + (on ? '' : 'primary')} onClick={() => { setErr(''); setOn(!on); setHz(-1) }}>{on ? 'Parar' : 'Activar micrófono'}</button>
      {err && <p className="error">{err}</p>}
    </div>
  )
}
