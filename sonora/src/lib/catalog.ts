import type { Album, Mix, Style, Track } from './types'
import { durationFor } from './synth'

export const STYLE_INFO: Record<Style, { name: string; hue: number; blurb: string }> = {
  lofi: { name: 'Lo-fi', hue: 28, blurb: 'Beats suaves para estudiar o descansar' },
  synthwave: { name: 'Synthwave', hue: 320, blurb: 'Neón, autopistas y nostalgia ochentera' },
  ambient: { name: 'Ambient', hue: 200, blurb: 'Paisajes sonoros para desconectar' },
  house: { name: 'House', hue: 265, blurb: 'Cuatro por cuatro hasta el amanecer' },
  chiptune: { name: 'Chiptune', hue: 140, blurb: 'Música de consola de 8 bits' },
}

// [álbum, artista, estilo, [[título, bpm], ...]]
const RAW: [string, string, Style, [string, number][]][] = [
  ['Café con lluvia', 'Noa Brisa', 'lofi', [['Ventana empañada', 72], ['Taza tibia', 68], ['Paraguas azul', 76]]],
  ['Siesta digital', 'Mateo Pausa', 'lofi', [['Vinilo gastado', 70], ['Domingo lento', 64], ['Tinta y té', 74]]],
  ['Neón en la A-7', 'Kira Vector', 'synthwave', [['Autopista 84', 108], ['Cromo y lluvia', 100], ['Faros lejanos', 112]]],
  ['Retrovisor', 'Delta Ocaso', 'synthwave', [['Último peaje', 104], ['Sol de gasolinera', 96], ['Matrícula 1986', 116]]],
  ['Niebla', 'Aurea Lumen', 'ambient', [['Bruma', 60], ['Marea quieta', 55], ['Costa sin nombre', 50]]],
  ['Cielo hondo', 'Sela Horizonte', 'ambient', [['Bajo la nieve', 58], ['Luz de planeta', 52], ['Respirar', 48]]],
  ['Pista 24', 'DJ Cobalto', 'house', [['Medianoche', 122], ['Luces de techo', 124], ['Sudor y neón', 126]]],
  ['Afterhours', 'Vera Pulso', 'house', [['Cuarto turno', 120], ['Pulso', 123], ['Última ronda', 125]]],
  ['Nivel 1', 'Pixel Romero', 'chiptune', [['Moneda dorada', 140], ['Castillo de bits', 132], ['Jefe final', 150]]],
  ['Modo fácil', 'Bit Lola', 'chiptune', [['Pausa en el menú', 120], ['Guardar partida', 128], ['Créditos', 110]]],
]

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
export { hash }

export const TRACKS: Track[] = []
export const ALBUMS: Album[] = []

RAW.forEach(([album, artist, style, list], ai) => {
  const albumId = `al${ai}`
  const baseHue = STYLE_INFO[style].hue + (ai % 2) * 28
  const ids: string[] = []
  list.forEach(([title, bpm], ti) => {
    const id = `t${ai}-${ti}`
    ids.push(id)
    TRACKS.push({
      id, title, artist, album, style, bpm, source: 'synth',
      seed: hash(title) % 100000, hue: (baseHue + ti * 9) % 360, duration: durationFor(bpm),
    })
  })
  ALBUMS.push({ id: albumId, title: album, artist, style, hue: baseHue, seed: hash(album) % 100000, trackIds: ids })
})

const byStyle = (...st: Style[]) => TRACKS.filter((t) => st.includes(t.style as Style)).map((t) => t.id)

export const MIXES: Mix[] = [
  { id: 'lofi', name: 'Tardes de lluvia', description: STYLE_INFO.lofi.blurb, hue: 28, seed: 11, trackIds: byStyle('lofi') },
  { id: 'synthwave', name: 'Autopista nocturna', description: STYLE_INFO.synthwave.blurb, hue: 320, seed: 22, trackIds: byStyle('synthwave') },
  { id: 'ambient', name: 'Niebla', description: STYLE_INFO.ambient.blurb, hue: 200, seed: 33, trackIds: byStyle('ambient') },
  { id: 'house', name: 'Pista de baile', description: STYLE_INFO.house.blurb, hue: 265, seed: 44, trackIds: byStyle('house') },
  { id: 'chiptune', name: 'Nivel bonus', description: STYLE_INFO.chiptune.blurb, hue: 140, seed: 55, trackIds: byStyle('chiptune') },
  { id: 'focus', name: 'Para concentrarte', description: 'Lo-fi y ambient sin distracciones', hue: 175, seed: 66, trackIds: byStyle('lofi', 'ambient') },
  { id: 'energy', name: 'Dosis de energía', description: 'House, synthwave y 8 bits para arrancar', hue: 12, seed: 77, trackIds: byStyle('house', 'synthwave', 'chiptune') },
]

const map = new Map(TRACKS.map((t) => [t.id, t]))
export const catalogTrack = (id: string) => map.get(id)
export const albumOf = (t: Track) => ALBUMS.find((a) => a.title === t.album && a.artist === t.artist)
export const artistsList = () => {
  const m = new Map<string, { name: string; hue: number; seed: number }>()
  for (const a of ALBUMS) if (!m.has(a.artist)) m.set(a.artist, { name: a.artist, hue: a.hue, seed: hash(a.artist) % 100000 })
  return [...m.values()]
}
