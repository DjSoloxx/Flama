import { useState } from 'react'
import { Share, X } from 'lucide-react'
import { setState, useStore } from '../lib/store'

export function InstallHint() {
  const s = useStore()
  const [gone, setGone] = useState(false)
  const standalone = (navigator as unknown as { standalone?: boolean }).standalone || window.matchMedia('(display-mode: standalone)').matches
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (standalone || !ios || s.hintSeen || gone) return null
  const close = () => { setGone(true); setState((d) => { d.hintSeen = true }) }
  return (
    <div className="card2 flex items-center gap-3 px-4 py-3 mb-4 text-[13px]">
      <Share size={18} strokeWidth={1.5} className="text-skyt shrink-0" />
      <p className="flex-1 text-mut leading-snug">Instala Flama: <span className="text-tx font-medium">Compartir → Añadir a pantalla de inicio</span></p>
      <button onClick={close} aria-label="Cerrar" className="p-1 text-mut"><X size={16} strokeWidth={1.5} /></button>
    </div>
  )
}
