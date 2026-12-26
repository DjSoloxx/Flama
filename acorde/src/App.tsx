import { useCallback, useEffect, useRef, useState } from 'react'
import { Editor } from './Editor'
import { SongView } from './SongView'
import { Library } from './screens/Library'
import { Listen } from './screens/Listen'
import { Tuner } from './screens/Tuner'
import { Dictionary } from './screens/Dictionary'
import { Settings } from './screens/Settings'
import { findSong, useSongs, type Song } from './lib/store'
import * as sp from './lib/spotify'
import { fetchLyrics, type LyricLine } from './lib/lyrics'
import { Detector } from './Detector'
import { Icon } from './Icon'

type Tab = 'now' | 'lib' | 'listen' | 'tuner' | 'chords' | 'cfg'
const TABS: [Tab, string, string][] = [['now', 'now', 'Suena'], ['lib', 'list', 'Canciones'], ['listen', 'mic', 'Escuchar'], ['tuner', 'tuner', 'Afinar'], ['chords', 'chords', 'Acordes'], ['cfg', 'cfg', 'Spotify']]

const fmt = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
const uid = () => Math.random().toString(36).slice(2, 10)

export default function App() {
  const [tab, setTab] = useState<Tab>('now')
  const { songs, save, remove } = useSongs()
  const [logged, setLogged] = useState(sp.isLoggedIn())
  const [authErr, setAuthErr] = useState('')
  const [pb, setPb] = useState<sp.Playback | null>(null)
  const [pbErr, setPbErr] = useState('')
  const [editing, setEditing] = useState<Song | null>(null)
  const [open, setOpen] = useState<Song | null>(null)
  const [view, setView] = useState<'chords' | 'lyrics'>('chords')

  useEffect(() => { sp.handleRedirect().then(e => { if (e) setAuthErr(e); setLogged(sp.isLoggedIn()); if (sp.isLoggedIn()) setTab('now') }) }, [])

  // Sondeo de reproducción
  const poll = useCallback(async () => {
    if (!sp.isLoggedIn()) return
    try { setPb(await sp.getPlayback()); setPbErr('') }
    catch (e) { const m = (e as Error).message; if (m === 'no-login') setLogged(false); else setPbErr(m) }
  }, [])
  useEffect(() => {
    if (!logged) return
    poll()
    const t = setInterval(poll, 3000)
    const vis = () => document.visibilityState === 'visible' && poll()
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis) }
  }, [logged, poll])

  const current = pb ? findSong(songs, pb.title, pb.artist, pb.id) : undefined

  const startEdit = (s: Song) => setEditing(s)
  const done = (s: Song) => { save(s); setEditing(null); if (open) setOpen(s) }

  let body: React.ReactNode
  if (editing) {
    body = <Editor song={editing} onSave={done} onCancel={() => setEditing(null)}
      onDelete={songs.some(s => s.id === editing.id) ? () => { remove(editing.id); setEditing(null); setOpen(null) } : undefined} />
  } else if (tab === 'now') {
    body = <NowPlaying logged={logged} pb={pb} err={pbErr || authErr} song={current} view={view} setView={setView}
      onSave={save} onEdit={startEdit} goCfg={() => setTab('cfg')}
      onCreate={() => pb && startEdit({ id: uid(), title: pb.title, artist: pb.artist, body: '', spotifyId: pb.id })} refresh={poll} />
  } else if (tab === 'lib') {
    body = open
      ? <div><button className="back" onClick={() => setOpen(null)}><Icon name="back" size={16} />Volver</button>
        <h2 className="songtitle">{open.title}<small>{open.artist}</small></h2>
        <SongView song={open} pb={pb && current?.id === open.id ? pb : null} onChange={s => { save(s); setOpen(s) }} onEdit={() => startEdit(open)} /></div>
      : <LibraryTab songs={songs} logged={logged} onOpen={setOpen} onNew={() => startEdit({ id: uid(), title: '', artist: '', body: '' })} onFromTrack={t => {
        const ex = findSong(songs, t.title, t.artist, t.id)
        if (ex) setOpen(ex); else startEdit({ id: uid(), title: t.title, artist: t.artist, body: '', spotifyId: t.id })
      }} />
  } else if (tab === 'listen') body = <Listen />
  else if (tab === 'tuner') body = <Tuner />
  else if (tab === 'chords') body = <Dictionary />
  else body = <div><Settings onChange={() => { setLogged(false); setPb(null) }} />{authErr && <p className="error pad">{authErr}</p>}</div>

  return (
    <div className="app">
      <header><span className="logo">Acorde</span>{logged && pb?.playing && <span className="live">Reproduciendo</span>}</header>
      <main>{body}</main>
      <nav>{TABS.map(([k, ic, label]) => (
        <button key={k} className={tab === k && !editing ? 'on' : ''} onClick={() => { setEditing(null); setTab(k); if (k === 'lib') setOpen(null) }}><Icon name={ic} size={21} />{label}</button>))}</nav>
    </div>
  )
}

function LibraryTab({ songs, logged, onOpen, onNew, onFromTrack }: { songs: Song[]; logged: boolean; onOpen: (s: Song) => void; onNew: () => void; onFromTrack: (t: sp.TrackHit) => void }) {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<sp.TrackHit[]>([])
  const timer = useRef<number>(0)
  useEffect(() => {
    window.clearTimeout(timer.current)
    if (!logged || q.trim().length < 3) { setHits([]); return }
    timer.current = window.setTimeout(() => sp.searchTracks(q).then(setHits).catch(() => setHits([])), 400)
  }, [q, logged])
  return (
    <div>
      <div className="panel nopad">
        {logged && <><h2>Buscar en Spotify</h2>
          <input placeholder="Canción o artista…" value={q} onChange={e => setQ(e.target.value)} />
          <ul className="list">{hits.map(t => (
            <li key={t.id}>
              {t.cover && <img src={t.cover} alt="" />}
              <div className="grow" onClick={() => onFromTrack(t)}><b>{t.title}</b><span className="muted">{t.artist}</span></div>
              <button className="iconbtn" aria-label="Reproducir" onClick={() => sp.play(t.uri).catch(() => alert('Reproducir desde Acorde requiere Spotify Premium y un dispositivo activo. Dale al play en Spotify.'))}><Icon name="play" size={18} /></button>
            </li>))}</ul></>}
      </div>
      <Library songs={songs} onOpen={onOpen} onNew={onNew} />
    </div>
  )
}

function NowPlaying({ logged, pb, err, song, view, setView, onSave, onEdit, goCfg, onCreate, refresh }: {
  logged: boolean; pb: sp.Playback | null; err: string; song?: Song; view: 'chords' | 'lyrics'; setView: (v: 'chords' | 'lyrics') => void
  onSave: (s: Song) => void; onEdit: (s: Song) => void; goCfg: () => void; onCreate: () => void; refresh: () => void
}) {
  const [lyrics, setLyrics] = useState<LyricLine[] | null | undefined>(undefined)
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 300); return () => clearInterval(t) }, [])
  useEffect(() => {
    setLyrics(undefined)
    if (pb) fetchLyrics(pb.title, pb.artist, pb.durationMs).then(setLyrics)
  }, [pb?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!logged) return (
    <div className="panel center hero">
      <div className="bigicon"><Icon name="now" size={44} /></div>
      <h1>Toca lo que escuchas</h1>
      <p className="muted">Conecta tu Spotify y Acorde te muestra los acordes y la letra de la canción que suena, con desplazamiento automático.</p>
      <button className="btn primary" onClick={goCfg}>Conectar Spotify</button>
      <p className="muted small">Mientras tanto puedes usar el afinador, el detector de acordes y el diccionario.</p>
    </div>)

  if (!pb) return (
    <div className="panel center">
      <div className="bigicon"><Icon name="now" size={44} /></div>
      <h2>No hay nada sonando</h2>
      <p className="muted">Abre Spotify y dale al play en cualquier dispositivo; aparecerá aquí en unos segundos.</p>
      {err && <p className="error">{err}</p>}
      <button className="btn" onClick={refresh}>Actualizar</button>
    </div>)

  const pos = pb.progressMs + (pb.playing ? now - pb.at : 0)
  const ci = lyrics ? lyrics.reduce((a, l, i) => (l.t <= pos + 300 ? i : a), -1) : -1

  return (
    <div>
      <div className="player">
        {pb.cover && <img src={pb.cover} alt="" />}
        <div className="grow"><b>{pb.title}</b><div className="muted">{pb.artist}</div>
          <div className="bar"><i style={{ width: Math.min(100, (pos / pb.durationMs) * 100) + '%' }} /></div>
          <div className="muted small between row"><span>{fmt(pos)}</span><span>{fmt(pb.durationMs)}</span></div></div>
        <div className="ctl">
          <button aria-label="Anterior" onClick={() => sp.previous().then(refresh).catch(() => { })}><Icon name="prev" size={20} /></button>
          <button onClick={() => (pb.playing ? sp.pause() : sp.play()).then(refresh).catch(() => alert('Los controles requieren Spotify Premium.'))}><Icon name={pb.playing ? 'pause' : 'play'} size={22} /></button>
          <button aria-label="Siguiente" onClick={() => sp.next().then(refresh).catch(() => { })}><Icon name="next" size={20} /></button>
        </div>
      </div>
      <div className="seg2">
        <button className={view === 'chords' ? 'on' : ''} onClick={() => setView('chords')}>Acordes</button>
        <button className={view === 'lyrics' ? 'on' : ''} onClick={() => setView('lyrics')}>Letra</button>
      </div>
      {view === 'chords' ? (song
        ? <SongView song={song} pb={pb} onChange={onSave} onEdit={() => onEdit(song)} />
        : <Detector pb={pb} lyrics={lyrics} onSave={onSave} onManual={onCreate} />)
        : <div className="lyrics">
          {lyrics === undefined && <p className="muted">Buscando letra…</p>}
          {lyrics === null && <p className="muted">No hay letra sincronizada para esta canción.</p>}
          {lyrics?.map((l, i) => <p key={i} ref={el => { if (el && i === ci) el.scrollIntoView({ block: 'center', behavior: 'smooth' }) }} className={i === ci ? 'cur' : ''}>{l.text || '·  ·  ·'}</p>)}
        </div>}
    </div>
  )
}
