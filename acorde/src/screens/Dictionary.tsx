import { useState } from 'react'
import { ChordDiagram } from '../ChordDiagram'

const ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
const QUALS: [string, string][] = [['', 'Mayor'], ['m', 'Menor'], ['7', '7'], ['m7', 'm7'], ['maj7', 'maj7'], ['sus2', 'sus2'], ['sus4', 'sus4'], ['dim', 'dim']]

export function Dictionary() {
  const [root, setRoot] = useState('C')
  return (
    <div className="panel">
      <h2>Diccionario de acordes</h2>
      <div className="pills">{ROOTS.map(r => <button key={r} className={'pill' + (r === root ? ' on' : '')} onClick={() => setRoot(r)}>{r}</button>)}</div>
      <div className="grid">{QUALS.map(([q, label]) => (
        <div key={q} className="cell"><ChordDiagram name={root + q} size={120} /><div className="muted small">{label}</div></div>))}</div>
    </div>
  )
}
