import { SynthPlayback, makeImpulse, noiseBuffer } from './synth'
import { getBlob } from './db'
import type { Track } from './types'

/** Motor de audio: sintetiza canciones del catálogo o reproduce archivos importados. */
class Engine {
  ctx: AudioContext | null = null
  analyser: AnalyserNode | null = null
  private master!: GainNode
  private mix!: GainNode
  private reverb!: ConvolverNode
  private noise!: AudioBuffer
  private el = new Audio()
  private synth: SynthPlayback | null = null
  private kind: 'synth' | 'file' | null = null
  private url: string | null = null
  private ended = false
  private volume = 0.8
  private loadId = 0
  onEnded: () => void = () => {}

  constructor() {
    this.el.preload = 'auto'
    this.el.addEventListener('ended', () => this.onEnded())
    setInterval(() => {
      if (this.kind === 'synth' && this.synth && this.ctx?.state === 'running' && !this.ended && this.synth.position() >= this.synth.duration - 0.03) {
        this.ended = true
        this.onEnded()
      }
    }, 200)
  }

  /** Debe llamarse dentro de un gesto del usuario la primera vez. */
  private ensure() {
    if (this.ctx) return this.ctx
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    this.ctx = ctx
    this.mix = ctx.createGain()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 4
    this.master = ctx.createGain()
    this.master.gain.value = this.volume
    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = 128
    this.analyser.smoothingTimeConstant = 0.8
    this.reverb = ctx.createConvolver()
    this.reverb.buffer = makeImpulse(ctx)
    this.noise = noiseBuffer(ctx)
    this.mix.connect(comp)
    this.reverb.connect(comp)
    comp.connect(this.master).connect(this.analyser).connect(ctx.destination)
    ctx.createMediaElementSource(this.el).connect(this.mix)
    return ctx
  }

  async load(track: Track, at = 0) {
    const id = ++this.loadId
    const ctx = this.ensure()
    this.synth?.stop()
    this.synth = null
    this.el.pause()
    this.ended = false
    if (ctx.state === 'suspended') await ctx.resume()
    if (track.source === 'synth') {
      this.kind = 'synth'
      this.synth = new SynthPlayback(ctx, this.mix, this.reverb, this.noise, { seed: track.seed, bpm: track.bpm!, style: track.style! })
      this.synth.start(at)
    } else {
      this.kind = 'file'
      const blob = await getBlob(track.id)
      if (id !== this.loadId) return
      if (!blob) throw new Error('No se encuentra el archivo en este dispositivo')
      if (this.url) URL.revokeObjectURL(this.url)
      this.url = URL.createObjectURL(blob)
      this.el.src = this.url
      this.el.currentTime = at
      await this.el.play()
    }
  }

  async play() {
    if (!this.ctx) return
    await this.ctx.resume()
    if (this.kind === 'file') await this.el.play()
  }
  pause() {
    if (this.kind === 'file') this.el.pause()
    else this.ctx?.suspend()
  }
  seek(t: number) {
    this.ended = false
    if (this.kind === 'synth') this.synth?.seek(t)
    else if (this.kind === 'file') this.el.currentTime = t
  }
  position() {
    if (this.kind === 'synth') return this.synth?.position() ?? 0
    return this.el.currentTime || 0
  }
  setVolume(v: number) {
    this.volume = v
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx!.currentTime, 0.02)
  }
  stop() {
    this.loadId++
    this.synth?.stop()
    this.synth = null
    this.el.pause()
    this.kind = null
  }
}

export const engine = new Engine()
