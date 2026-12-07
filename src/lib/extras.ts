import type { AppState } from './types'
import { replaceState } from './store'
import { dateKey } from './dates'

async function shareOrDownload(name: string, mime: string, content: string) {
  const file = new File([content], name, { type: mime })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  const standalone = (navigator as unknown as { standalone?: boolean }).standalone
  if (standalone && nav.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return } catch { /* cancelado */ }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export const exportBackup = (s: AppState) => shareOrDownload(`flama-backup-${dateKey()}.json`, 'application/json', JSON.stringify({ app: 'flama', v: 1, data: s }, null, 2))

export async function importBackup(file: File): Promise<boolean> {
  try {
    const j = JSON.parse(await file.text())
    if (j?.app !== 'flama' || !j.data?.logs) return false
    replaceState(j.data)
    return true
  } catch { return false }
}

export function exportReminder(hour: string, name: string) {
  const [h, m] = hour.split(':').map(Number)
  const pad = (n: number) => String(n).padStart(2, '0')
  const d = dateKey().replace(/-/g, '')
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Flama//ES', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:flama-daily-${Date.now()}@flama`,
    `DTSTAMP:${d}T000000Z`,
    `DTSTART;TZID=Europe/Madrid:${d}T${pad(h)}${pad(m)}00`,
    `DTEND;TZID=Europe/Madrid:${d}T${pad(h)}${pad(m + 15 > 59 ? 59 : m + 15)}00`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:Flama · Tu sesión de hoy',
    `DESCRIPTION:${name ? name + ', ' : ''}tu racha te espera. Abre Flama y haz tu sesión.`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Flama', 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  return shareOrDownload('flama-recordatorio.ics', 'text/calendar', ics)
}
