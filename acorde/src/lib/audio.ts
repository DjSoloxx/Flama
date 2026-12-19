// Micrófono, afinador (autocorrelación) y detector de acordes (cromagrama).
export async function openMic() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
  const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
  const src = ctx.createMediaStreamSource(stream)
  const an = ctx.createAnalyser()
  an.fftSize = 8192
  an.smoothingTimeConstant = 0.6
  src.connect(an)
  return { ctx, an, close: () => { stream.getTracks().forEach(t => t.stop()); ctx.close() } }
}

export const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

/** Frecuencia fundamental (Hz) o -1 si no hay señal clara. */
export function detectPitch(buf: Float32Array, sampleRate: number): number {
  const n = buf.length
  let rms = 0
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i]
  rms = Math.sqrt(rms / n)
  if (rms < 0.008) return -1
  const minLag = Math.floor(sampleRate / 1000), maxLag = Math.floor(sampleRate / 60)
  const size = n >> 1
  const d = new Float32Array(maxLag + 1)
  // Diferencia acumulada normalizada (YIN)
  for (let tau = 1; tau <= maxLag; tau++) {
    let s = 0
    for (let i = 0; i < size; i++) { const x = buf[i] - buf[i + tau]; s += x * x }
    d[tau] = s
  }
  let run = 0
  for (let tau = 1; tau <= maxLag; tau++) { run += d[tau]; d[tau] = run ? (d[tau] * tau) / run : 1 }
  let best = -1
  for (let tau = minLag; tau < maxLag; tau++) {
    if (d[tau] < 0.15) {
      while (tau + 1 < maxLag && d[tau + 1] < d[tau]) tau++
      best = tau
      break
    }
  }
  if (best < 0) return -1
  const a = d[best - 1] ?? d[best], b = d[best], c = d[best + 1] ?? d[best]
  const denom = 2 * (2 * b - c - a)
  const shift = denom ? (c - a) / denom : 0
  return sampleRate / (best + shift)
}

export const STRINGS = [
  { name: 'E', oct: 2, f: 82.41 }, { name: 'A', oct: 2, f: 110 }, { name: 'D', oct: 3, f: 146.83 },
  { name: 'G', oct: 3, f: 196 }, { name: 'B', oct: 3, f: 246.94 }, { name: 'E', oct: 4, f: 329.63 },
]

export function freqToNote(f: number) {
  const midi = 69 + 12 * Math.log2(f / 440)
  const r = Math.round(midi)
  return { name: NAMES[((r % 12) + 12) % 12], oct: Math.floor(r / 12) - 1, cents: Math.round((midi - r) * 100) }
}

// ---- Detector de acordes ----
interface Tpl { label: string; v: number[] }
const mk = (label: string, root: number, ints: number[]): Tpl => {
  const v = new Array(12).fill(0)
  ints.forEach((i, k) => { v[(root + i) % 12] = k === 0 ? 1.2 : 1 })
  return { label: NAMES[root] + label, v }
}
const TEMPLATES: Tpl[] = []
for (let r = 0; r < 12; r++) {
  TEMPLATES.push(mk('', r, [0, 4, 7]), mk('m', r, [0, 3, 7]), mk('7', r, [0, 4, 7, 10]), mk('m7', r, [0, 3, 7, 10]))
}

export function chroma(an: AnalyserNode, sampleRate: number): number[] {
  const bins = new Float32Array(an.frequencyBinCount)
  an.getFloatFrequencyData(bins)
  const c = new Array(12).fill(0)
  const hz = sampleRate / an.fftSize
  const lo = Math.ceil(70 / hz), hi = Math.floor(2000 / hz)
  for (let i = lo; i < hi; i++) {
    const mag = Math.pow(10, bins[i] / 20)
    if (!isFinite(mag)) continue
    const midi = 69 + 12 * Math.log2((i * hz) / 440)
    const pc = ((Math.round(midi) % 12) + 12) % 12
    c[pc] += mag / (1 + (i * hz) / 1000) // los graves pesan algo más
  }
  const max = Math.max(...c)
  return max > 0 ? c.map(x => x / max) : c
}

export function matchChord(c: number[]): { label: string; score: number } | null {
  const energy = c.reduce((a, b) => a + b, 0)
  if (energy < 0.5) return null
  let best: { label: string; score: number } | null = null
  for (const t of TEMPLATES) {
    let dot = 0, na = 0, nb = 0
    for (let i = 0; i < 12; i++) { dot += c[i] * t.v[i]; na += c[i] * c[i]; nb += t.v[i] * t.v[i] }
    let s = dot / Math.sqrt(na * nb || 1)
    if (/7$/.test(t.label)) s -= 0.04 // favorece tríadas simples ante la duda
    if (!best || s > best.score) best = { label: t.label, score: s }
  }
  return best && best.score > 0.72 ? best : null
}
