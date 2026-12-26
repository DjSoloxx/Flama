import { useState } from 'react'
import type { Song } from './lib/store'

export function Editor({ song, onSave, onCancel, onDelete }: { song: Song; onSave: (s: Song) => void; onCancel: () => void; onDelete?: () => void }) {
  const [s, setS] = useState(song)
  return (
    <div className="panel">
      <h2>{song.builtin || song.body ? 'Editar canción' : 'Nueva canción'}</h2>
      <input placeholder="Título" value={s.title} onChange={e => setS({ ...s, title: e.target.value })} />
      <input placeholder="Artista" value={s.artist} onChange={e => setS({ ...s, artist: e.target.value })} />
      <textarea rows={14} spellCheck={false} placeholder={'Pega aquí los acordes.\n\nFormato 1 (acordes sobre la letra):\nAm        C\nLetra de la canción\n\nFormato 2 (ChordPro):\n[Am]Letra de la [C]canción\n\nSecciones: [Verso], [Estribillo]…'}
        value={s.body} onChange={e => setS({ ...s, body: e.target.value })} />
      <div className="row">
        <button className="btn primary" disabled={!s.title.trim()} onClick={() => onSave({ ...s, builtin: false })}>Guardar</button>
        <button className="btn" onClick={onCancel}>Cancelar</button>
        {onDelete && <button className="btn danger" onClick={onDelete}>Borrar</button>}
      </div>
    </div>
  )
}
