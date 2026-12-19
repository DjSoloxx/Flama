import { useEffect, useState } from 'react'
import { engine } from '../lib/engine'
import { player } from '../lib/player'

/** Posición de reproducción en segundos, refrescada 4 veces por segundo mientras suena. */
export function useProgress() {
  const { playing, index, queue } = player.use()
  const [pos, setPos] = useState(0)
  const id = queue[index]?.id
  useEffect(() => {
    setPos(engine.position())
    if (!playing) return
    const t = setInterval(() => setPos(engine.position()), 250)
    return () => clearInterval(t)
  }, [playing, id])
  return pos
}
