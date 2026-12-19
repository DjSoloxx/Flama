import type { Style } from './types'

/* ───────── Música procedural ─────────
 * Cada canción se compone en el momento a partir de (semilla, bpm, estilo):
 * tonalidad, progresión, melodía y arreglo por secciones. Cero audios, cero copyright.
 */

export function mulberry32(a: number) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const barsFor = (bpm: number) => Math.max(16, Math.round((150 * bpm) / 240 / 8) * 8)
export const durationFor = (bpm: number) => Math.round((barsFor(bpm) * 240) / bpm)

const MINOR = [0, 2, 3, 5, 7, 8, 10]
const MAJOR = [0, 2, 4, 5, 7, 9, 11]
const LYDIAN = [0, 2, 4, 6, 7, 9, 11]
const degMidi = (root: number, scale: number[], deg: number) =>
  root + scale[((deg % 7) + 7) % 7] + 12 * Math.floor(deg / 7)

interface Cfg {
  scale: number[]
  progs: number[][]
  root: [number, number]
  chordBars: number
  seventh: boolean
  swing: number
  kick: number[]
  snare: number[]
  hat: number[]
  pad: { type: OscillatorType; gain: number; cutoff: number; attack: number; release: number } | null
  stab: number[] | null
  bass: { type: OscillatorType; gain: number; cutoff: number; steps: Record<number, number>; len: number } | null
  arp: { type: OscillatorType; gain: number; every: number; pattern: number[]; cutoff: number; len: number; oct: number } | null
  lead: { type: OscillatorType; gain: number; density: number; cutoff: number; len: number } | null
  wet: number
}

const z = (s: string) => s.split('').map(Number)
const STYLES: Record<Style, Cfg> = {
  lofi: {
    scale: MINOR, progs: [[1, 4, 0, 5], [0, 5, 2, 6], [3, 6, 0, 0]], root: [48, 54], chordBars: 1, seventh: true, swing: 0.3,
    kick: [1, 0, 0, 0, 0, 0, 0.6, 0, 0, 0, 1, 0, 0, 0, 0, 0], snare: z('0000100000001000'),
    hat: [0.5, 0, 0.3, 0, 0.5, 0, 0.3, 0, 0.5, 0, 0.3, 0, 0.5, 0, 0.3, 0.2],
    pad: { type: 'triangle', gain: 0.1, cutoff: 1300, attack: 0.05, release: 0.6 }, stab: null,
    bass: { type: 'sine', gain: 0.4, cutoff: 500, steps: { 0: 0, 6: 2, 10: 1 }, len: 2.4 },
    arp: null, lead: { type: 'sine', gain: 0.16, density: 0.32, cutoff: 3000, len: 2 }, wet: 0.4,
  },
  synthwave: {
    scale: MINOR, progs: [[0, 5, 2, 6], [0, 6, 5, 6], [5, 6, 0, 0]], root: [45, 51], chordBars: 1, seventh: false, swing: 0,
    kick: z('1000000010100000'), snare: z('0000100000001000'),
    hat: [0.6, 0, 0.4, 0, 0.6, 0, 0.4, 0, 0.6, 0, 0.4, 0, 0.6, 0, 0.4, 0],
    pad: { type: 'sawtooth', gain: 0.045, cutoff: 1700, attack: 0.25, release: 0.5 }, stab: null,
    bass: { type: 'sawtooth', gain: 0.2, cutoff: 650, steps: { 0: 0, 2: 0, 4: 0, 6: 1, 8: 0, 10: 0, 12: 0, 14: 1 }, len: 1.7 },
    arp: { type: 'sawtooth', gain: 0.05, every: 2, pattern: [0, 1, 2, 1], cutoff: 3200, len: 1.4, oct: 1 },
    lead: { type: 'sawtooth', gain: 0.07, density: 0.45, cutoff: 2600, len: 2.5 }, wet: 0.32,
  },
  ambient: {
    scale: LYDIAN, progs: [[0, 4, 5, 3], [0, 2, 3, 1], [3, 0, 4, 5]], root: [48, 55], chordBars: 2, seventh: true, swing: 0,
    kick: z('0'.repeat(16)), snare: z('0'.repeat(16)), hat: z('0'.repeat(16)),
    pad: { type: 'sine', gain: 0.12, cutoff: 1900, attack: 1.6, release: 1.8 }, stab: null,
    bass: { type: 'sine', gain: 0.3, cutoff: 400, steps: { 0: 0 }, len: 30 },
    arp: { type: 'sine', gain: 0.06, every: 4, pattern: [0, 2, 1, 3], cutoff: 3500, len: 5, oct: 1 },
    lead: { type: 'sine', gain: 0.09, density: 0.1, cutoff: 3000, len: 6 }, wet: 0.75,
  },
  house: {
    scale: MINOR, progs: [[0, 0, 3, 4], [5, 6, 0, 0], [0, 2, 5, 6]], root: [45, 50], chordBars: 1, seventh: true, swing: 0.04,
    kick: z('1000100010001000'), snare: z('0000100000001000'),
    hat: [0.15, 0, 1, 0, 0.15, 0, 1, 0, 0.15, 0, 1, 0, 0.15, 0, 1, 0.2],
    pad: null, stab: [0, 3, 6, 10],
    bass: { type: 'sawtooth', gain: 0.22, cutoff: 520, steps: { 2: 0, 6: 0, 10: 0, 14: 2 }, len: 1.6 },
    arp: null, lead: { type: 'square', gain: 0.045, density: 0.3, cutoff: 2200, len: 1.6 }, wet: 0.2,
  },
  chiptune: {
    scale: MAJOR, progs: [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 0]], root: [50, 57], chordBars: 1, seventh: false, swing: 0,
    kick: z('1000001010000010'), snare: z('0000100000001000'),
    hat: [0.5, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0.5, 0],
    pad: null, stab: null,
    bass: { type: 'triangle', gain: 0.35, cutoff: 1200, steps: { 0: 0, 2: 2, 4: 1, 6: 2, 8: 0, 10: 2, 12: 1, 14: 2 }, len: 1.6 },
    arp: { type: 'square', gain: 0.04, every: 1, pattern: [0, 1, 2, 1], cutoff: 7000, len: 0.9, oct: 1 },
    lead: { type: 'square', gain: 0.06, density: 0.6, cutoff: 6000, len: 1.7 }, wet: 0.06,
  },
}

interface Note { deg: number; len: number }
interface Plan { cfg: Cfg; root: number; prog: number[]; melody: (Note | null)[][]; bars: number; stepDur: number }

function buildPlan(seed: number, bpm: number, style: Style): Plan {
  const cfg = STYLES[style]
  const rng = mulberry32(seed * 9973 + 7)
  const root = cfg.root[0] + Math.floor(rng() * (cfg.root[1] - cfg.root[0] + 1))
  const prog = cfg.progs[Math.floor(rng() * cfg.progs.length)]
  const lead = cfg.lead
  const melody = prog.map((r) => {
    let deg = r + 7 + 2
    const row: (Note | null)[] = []
    for (let s = 0; s < 16; s++) {
      const strong = s % 4 === 0
      const chance = lead ? lead.density * (strong ? 1.6 : 1) : 0
      if (!lead || rng() > chance) { row.push(null); continue }
      if (strong) {
        const tones = [r + 7, r + 9, r + 11]
        deg = tones.reduce((a, b) => (Math.abs(b - deg) < Math.abs(a - deg) ? b : a))
      } else {
        deg += [-2, -1, -1, 1, 1, 2][Math.floor(rng() * 6)]
      }
      deg = Math.max(r + 5, Math.min(r + 12, deg))
      row.push({ deg, len: 1 + Math.floor(rng() * 3) })
    }
    return row
  })
  return { cfg, root, prog, melody, bars: barsFor(bpm), stepDur: 60 / bpm / 4 }
}

/* ───────── voces ───────── */
function noiseBuffer(ctx: BaseAudioContext) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return b
}
export function makeImpulse(ctx: BaseAudioContext, secs = 2.4) {
  const n = Math.floor(ctx.sampleRate * secs)
  const b = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6)
  }
  return b
}
export { noiseBuffer }

interface Env { ctx: AudioContext; bus: AudioNode; noise: AudioBuffer }

function tone(e: Env, midi: number, t: number, hold: number, type: OscillatorType, gain: number, cutoff: number, attack = 0.005, release = 0.12, detune = 0) {
  const f = 440 * Math.pow(2, (midi - 69) / 12)
  const g = e.ctx.createGain()
  const lp = e.ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = cutoff
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(gain, t + attack)
  g.gain.setValueAtTime(gain, t + Math.max(attack, hold))
  g.gain.setTargetAtTime(0.0001, t + Math.max(attack, hold), release / 3)
  const end = t + Math.max(attack, hold) + release + 0.05
  const mk = (d: number) => {
    const o = e.ctx.createOscillator()
    o.type = type
    o.frequency.value = f
    o.detune.value = d
    o.connect(lp)
    o.start(t)
    o.stop(end)
  }
  mk(0)
  if (detune) mk(detune)
  lp.connect(g).connect(e.bus)
}

function kick(e: Env, t: number, v: number) {
  const o = e.ctx.createOscillator()
  const g = e.ctx.createGain()
  o.frequency.setValueAtTime(150, t)
  o.frequency.exponentialRampToValueAtTime(42, t + 0.14)
  g.gain.setValueAtTime(0.9 * v, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.32)
  o.connect(g).connect(e.bus)
  o.start(t)
  o.stop(t + 0.35)
}
function noiseHit(e: Env, t: number, dur: number, gain: number, type: BiquadFilterType, freq: number) {
  const s = e.ctx.createBufferSource()
  s.buffer = e.noise
  const f = e.ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  const g = e.ctx.createGain()
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  s.connect(f).connect(g).connect(e.bus)
  s.start(t, Math.random() * 0.5)
  s.stop(t + dur + 0.02)
}
const snare = (e: Env, t: number, v: number) => { noiseHit(e, t, 0.17, 0.35 * v, 'bandpass', 1900); tone(e, 55, t, 0.04, 'triangle', 0.2 * v, 900, 0.001, 0.08) }
const hat = (e: Env, t: number, v: number, open: boolean) => noiseHit(e, t, open ? 0.16 : 0.04, 0.16 * v, 'highpass', 7500)

/* ───────── reproductor de una canción ───────── */
export class SynthPlayback {
  private bus: GainNode | null = null
  private timer: ReturnType<typeof setInterval> | undefined
  private nextStep = 0
  private nextTime = 0
  private plan: Plan
  private env!: Env
  constructor(
    private ctx: AudioContext,
    private out: AudioNode,
    private reverb: AudioNode,
    private noise: AudioBuffer,
    track: { seed: number; bpm: number; style: Style },
  ) {
    this.plan = buildPlan(track.seed, track.bpm, track.style)
  }

  get duration() { return (this.plan.bars * 16 * this.plan.stepDur) }

  start(at = 0) {
    this.seek(at)
    this.timer = setInterval(() => this.pump(), 120)
  }

  position() {
    const p = this.nextStep * this.plan.stepDur - (this.nextTime - this.ctx.currentTime)
    return Math.max(0, Math.min(this.duration, p))
  }

  seek(t: number) {
    this.killBus()
    const bus = this.ctx.createGain()
    bus.connect(this.out)
    const send = this.ctx.createGain()
    send.gain.value = this.plan.cfg.wet
    bus.connect(send).connect(this.reverb)
    this.bus = bus
    this.env = { ctx: this.ctx, bus, noise: this.noise }
    const sd = this.plan.stepDur
    this.nextStep = Math.ceil(t / sd)
    this.nextTime = this.ctx.currentTime + 0.08 + (this.nextStep * sd - t)
    this.pump()
  }

  stop() {
    clearInterval(this.timer)
    this.killBus()
  }

  private killBus() {
    const b = this.bus
    if (!b) return
    b.gain.cancelScheduledValues(this.ctx.currentTime)
    b.gain.setTargetAtTime(0, this.ctx.currentTime, 0.015)
    setTimeout(() => b.disconnect(), 400)
    this.bus = null
  }

  private pump() {
    if (!this.bus) return
    const total = this.plan.bars * 16
    while (this.nextTime < this.ctx.currentTime + 1.6 && this.nextStep < total) {
      const swing = this.nextStep % 2 === 1 ? this.plan.cfg.swing * this.plan.stepDur : 0
      this.step(this.nextStep, this.nextTime + swing, total)
      this.nextStep++
      this.nextTime += this.plan.stepDur
    }
    // tras el final, seguimos avanzando el reloj para que position() llegue a duration
    if (this.nextStep >= total) { /* nada que programar */ }
  }

  private step(n: number, t: number, total: number) {
    const { cfg, root, prog, melody, stepDur } = this.plan
    const e = this.env
    const b = Math.floor(n / 16)
    const s = n % 16
    const sec = Math.floor(b / 8) % 4
    const ci = Math.floor(b / cfg.chordBars) % prog.length
    const rd = prog[ci]
    const fade = Math.max(0, Math.min(1, (total - n) / 32))
    const chord = [rd, rd + 2, rd + 4, ...(cfg.seventh ? [rd + 6] : [])].map((d) => degMidi(root, cfg.scale, d))
    const drums = sec !== 2
    const jit = () => (Math.random() - 0.5) * 0.008

    if (cfg.pad && s === 0 && b % cfg.chordBars === 0) {
      const hold = stepDur * 16 * cfg.chordBars
      chord.forEach((m) => tone(e, m, t, hold, cfg.pad!.type, cfg.pad!.gain * fade, cfg.pad!.cutoff, cfg.pad!.attack, cfg.pad!.release, 7))
    }
    if (cfg.stab?.includes(s) && sec !== 0) {
      chord.forEach((m) => tone(e, m + 12, t, stepDur * 1.2, 'sawtooth', 0.035 * fade, 1800, 0.004, 0.12))
    }
    if (cfg.bass && sec !== 2 && s in cfg.bass.steps) {
      const bm = degMidi(root, cfg.scale, rd) - 12 + [0, 12, 7][cfg.bass.steps[s]]
      tone(e, bm, t + jit(), cfg.bass.len * stepDur, cfg.bass.type, cfg.bass.gain * fade, cfg.bass.cutoff, 0.01, 0.1)
    }
    if (cfg.arp && (sec === 1 || sec === 3) && s % cfg.arp.every === 0) {
      const k = (s / cfg.arp.every + b) % cfg.arp.pattern.length
      const m = chord[cfg.arp.pattern[k] % chord.length] + 12 * cfg.arp.oct
      tone(e, m, t, cfg.arp.len * stepDur, cfg.arp.type, cfg.arp.gain * fade, cfg.arp.cutoff, 0.004, 0.1)
    }
    if (cfg.lead && sec >= 1) {
      const note = melody[ci][s]
      if (note) {
        const m = degMidi(root, cfg.scale, note.deg) + (sec === 3 ? 12 : 0)
        tone(e, m, t + jit(), note.len * stepDur * cfg.lead.len / 2, cfg.lead.type, cfg.lead.gain * fade, cfg.lead.cutoff, 0.01, 0.25, 4)
      }
    }
    if (drums) {
      if (cfg.kick[s]) kick(e, t, cfg.kick[s] * fade)
      if (cfg.snare[s] && sec !== 0) snare(e, t + jit(), cfg.snare[s] * fade)
      if (cfg.hat[s]) hat(e, t + jit(), cfg.hat[s] * fade, cfg.hat[s] === 1)
    }
  }
}
