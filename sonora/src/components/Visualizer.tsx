import { useEffect, useRef } from 'react'
import { engine } from '../lib/engine'
import { player } from '../lib/player'

export default function Visualizer({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { playing } = player.use()
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const g = c.getContext('2d')!
    let raf = 0
    const data = new Uint8Array(64)
    const draw = () => {
      const w = c.width = c.clientWidth * 2
      const h = c.height = c.clientHeight * 2
      g.clearRect(0, 0, w, h)
      engine.analyser?.getByteFrequencyData(data)
      const n = 32
      const bw = w / n
      for (let i = 0; i < n; i++) {
        const v = playing ? data[i + 1] / 255 : 0
        const bh = Math.max(4, v * h)
        g.fillStyle = `rgba(255,255,255,${0.25 + v * 0.5})`
        g.beginPath()
        g.roundRect(i * bw + 3, h - bh, bw - 6, bh, 4)
        g.fill()
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [playing])
  return <canvas ref={ref} className={className} aria-hidden />
}
