import { useState } from 'react'
import type { Song } from '../lib/store'

export function Library({ songs, onOpen, onNew }: { songs: Song[]; onOpen: (s: Song) => void; onNew: () => void }) {
  const [q, setQ] = useState('')
  const list = songs.filter(s => (s.title + ' ' + s.artist).toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="panel">
      <div className="row between"><h2>Mi biblioteca</h2><button className="btn primary" onClick={onNew}>+ Añadir</button></div>
      <input placeholder="Buscar en mis canciones…" value={q} onChange={e => setQ(e.target.value)} />
      {list.length === 0 && <p className="muted">No hay canciones. Pulsa «Añadir» y pega los acordes (ChordPro o acordes sobre la letra).</p>}
      <ul className="list">{list.map(s => (
        <li key={s.id} onClick={() => onOpen(s)}><b>{s.title}</b><span className="muted">{s.artist}</span></li>))}</ul>
    </div>
  )
}
