const TZ = 'Europe/Madrid'
const fmtDate = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
const fmtHour = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false })

/** YYYY-MM-DD en hora local de España */
export const dateKey = (d: Date = new Date()) => fmtDate.format(d)
export const hourES = (d: Date = new Date()) => parseInt(fmtHour.format(d), 10) % 24
export const toUTC = (k: string) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) }
export const addDays = (k: string, n: number) => new Date(toUTC(k) + n * 86400000).toISOString().slice(0, 10)
export const diffDays = (a: string, b: string) => Math.round((toUTC(b) - toUTC(a)) / 86400000)
/** Lunes=0 … Domingo=6 */
export const weekdayIdx = (k: string) => (new Date(toUTC(k)).getUTCDay() + 6) % 7
export const weekStart = (k: string) => addDays(k, -weekdayIdx(k))
export const weekKey = (k: string) => weekStart(k)
export const DAY_LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
export const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const fmtShort = (k: string) => { const [, m, d] = k.split('-').map(Number); return `${d} ${MONTHS[m - 1]}` }
export const dayNum = (k: string) => parseInt(k.slice(8), 10)

/** Semilla determinista y PRNG */
export function rng(seed: number) {
  let a = seed >>> 0 || 1
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
