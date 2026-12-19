import { useEffect, useMemo, useRef, useState } from 'react'
import { chroma, matchChord, openMic } from './lib/audio'
import { buildSheet, clearVotes, coverage, timeline, vote, votesFor } from './lib/autochord'
import type { LyricLine } from './lib/lyrics'
import type { Playback } from './lib/spotify'
import * as sp from './lib/spotify'
import type { Song } from './lib/store'
import { SongView } from './SongView'
import { Icon } from './Icon'

interface Props { pb: Playback; lyrics: LyricLine[] | null | undefined; onSave: (s: Song) => void; onManual: () => void }

export function Detector({ pb, lyrics, onSave, onManual }: Props) {
  const [on, setOn] = useState(false)
  const [err, setErr] = useState('')
  const [cur, setCur] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const [draft, setDraft] = useState<Song | null>(null)
  const pbRef = useRef(pb)
  pbRef.current = pb
  const votes = votesFor(pb.id)

  useEffect(() => {
    if (!on) return
    let stop = false
    let handle: Awaited<ReturnType<typeof openMic>> | null = null
    openMic().then(m => {
      if (stop) { m.close(); return }
      handle = m
      const smooth = new Array(12).fill(0)
      let last: string | null = null, run = 0
      const loop = () => {
        if (stop) return
        const c = chroma(m.an, m.ctx.sampleRate)
        for (let i = 0; i < 12; i++) smooth[i] = smooth[i] * 0.5 + c[i] * 0.5
        const best = matchChord(smooth)?.label ?? null
        run = best === last ? run + 1 : 1
        last = best
        const p = pbRef.current
        if (best && run >= 2) {
          setCur(best)
          if (p.playing) { vote(votes, p.progressMs + (Date.now() - p.at), best); setTick(t => t + 1) }
        }
        setTimeout(loop, 120)
      }
      loop()
    }).catch(() => { setErr('No se pudo usar el micrófono. Permite el acceso en el navegador.'); setOn(false) })
    return () => { stop = true; handle?.close() }
  }, [on, pb.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const segs = useMemo(() => timeline(votes), [tick, pb.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const body = useMemo(() => buildSheet(segs, lyrics, pb.durationMs), [segs, lyrics, pb.durationMs])
  const cov = Math.round(coverage(votes, pb.durationMs) * 100)
  useEffect(() => { setDraft(d => ({ id: 'draft-' + pb.id, title: pb.title, artist: pb.artist, spotifyId: pb.id, body, transpose: d?.transpose, capo: d?.capo })) }, [body, pb.id, pb.title, pb.artist])

  return (
    <div>
      <div className="panel">
        <h2>Detectar acordes de esta canción</h2>
        <ol className="steps">
          <li>Pulsa <b>Empezar</b> y deja que suene la canción <b>desde el principio</b>.</li>
          <li>Mantén esta pantalla abierta y el móvil cerca del altavoz (o pon la música en otro aparato).</li>
          <li>Los acordes se colocan solos sobre la letra. Cuando te guste, pulsa <b>Guardar</b>.</li>
        </ol>
        <div className="row">
          <button className={'btn ' + (on ? '' : 'primary')} onClick={() => { setErr(''); setOn(!on) }}>
            <Icon name={on ? 'stop' : 'rec'} size={16} />{on ? 'Parar' : segs.length ? 'Seguir detectando' : 'Empezar'}
          </button>
          <button className="btn" onClick={() => sp.seek(0).catch(() => alert('Reiniciar la canción desde aquí requiere Spotify Premium. Hazlo desde Spotify.'))}>Reiniciar canción</button>
        </div>
        {err && <p className="error">{err}</p>}
        <div className="detect-status">
          <div><span className="muted small">Acorde ahora</span><div className="nowchord">{on ? cur ?? '…' : '–'}</div></div>
          <div className="grow"><span className="muted small">Canción cubierta: {cov}%</span><div className="bar"><i style={{ width: cov + '%' }} /></div></div>
        </div>
        {lyrics === null && <p className="muted small">No hay letra sincronizada para esta canción: se guardarán solo los acordes en orden.</p>}
      </div>

      {draft && segs.length > 0 && <>
        <div className="row between pad2">
          <h2>Vista previa</h2>
          <div className="row">
            {segs.length > 0 && <button className="btn" onClick={() => { clearVotes(pb.id); setTick(t => t + 1); setCur(null) }}>Borrar</button>}
            <button className="btn primary" onClick={() => onSave({ ...draft, id: Math.random().toString(36).slice(2, 10) })}><Icon name="save" size={16} />Guardar en mis canciones</button>
          </div>
        </div>
        <SongView song={draft} pb={null} onChange={setDraft} onEdit={onManual} />
      </>}
      <button className="link" onClick={onManual}>Prefiero pegar los acordes a mano</button>
    </div>
  )
}
