let ctx: AudioContext | null = null
export function unlockAudio() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!ctx && AC) ctx = new AC()
    ctx?.resume()
  } catch { /* sin audio */ }
}
export function beep(freq = 880, ms = 120, vol = 0.18) {
  if (!ctx) return
  try {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'sine'; o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000)
    o.connect(g).connect(ctx.destination)
    o.start(); o.stop(ctx.currentTime + ms / 1000 + 0.02)
  } catch { /* ignore */ }
}
export function speak(text: string) {
  try {
    if (!('speechSynthesis' in window)) return
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'es-ES'; u.rate = 1.05
    const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith('es'))
    if (v) u.voice = v
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  } catch { /* ignore */ }
}
export const stopSpeech = () => { try { speechSynthesis?.cancel() } catch { /* ignore */ } }
