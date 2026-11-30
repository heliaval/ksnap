import { cardShape } from './doctype'
import type { Doc, Page } from './types'

export interface CalendarEvent { title: string; start: Date; end: Date; allDay: boolean; details: string; location?: string }

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
// Regexes only, never Date string parsing (WebKit rejects "Dec 6").
const DATE_SRC = String.raw`(?:(?<iy>\d{4})-(?<im>\d{2})-(?<id>\d{2})|(?<um>\d{1,2})\/(?<ud>\d{1,2})\/(?<uy>\d{4})|\b(?<mn>[a-z]{3,9})\.?\s+(?<md>\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s+(?<my>\d{4})\b)?)`
const SEP = /\s*(?:-|–|—|to|thru|through|until)\s*/iy
const BARE_DAY = /(\d{1,2})(?![\d:]|\s*[ap]\.?m)/iy

interface Part { y?: number; m: number; d: number }
interface Raw { s: Part; e: Part; at: number; to: number }

function part(g: Record<string, string | undefined>): Part | null {
  const p = g.iy ? { y: +g.iy, m: +g.im! - 1, d: +g.id! }
    : g.um ? { y: +g.uy!, m: +g.um - 1, d: +g.ud! }
    : { y: g.my ? +g.my : undefined, m: g.mn!.length >= 3 ? MONTHS.findIndex((n) => n.startsWith(g.mn!.toLowerCase())) : -1, d: +g.md! }
  return p.m >= 0 && p.m < 12 && p.d >= 1 && p.d <= 31 ? p : null
}

/** Every date or date range in a text, plus the text with those spans blanked (so "3 - 7" in "Dec 3 - 7" is never read as a time). */
function scan(text: string) {
  const out: Raw[] = []
  const re = new RegExp(DATE_SRC, 'gi')
  const end = new RegExp(DATE_SRC, 'iy')
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    const s = part(m.groups!)
    if (!s) { re.lastIndex = m.index + 1; continue }
    let e: Part = s
    let to = re.lastIndex
    SEP.lastIndex = to
    if (SEP.test(text)) {
      end.lastIndex = SEP.lastIndex
      const em = end.exec(text)
      const ep = em && part(em.groups!)
      if (ep) { e = ep; to = end.lastIndex } else {
        BARE_DAY.lastIndex = SEP.lastIndex
        const b = BARE_DAY.exec(text)
        if (b && +b[1] >= 1 && +b[1] <= 31) { e = { m: s.m, d: +b[1] }; to = BARE_DAY.lastIndex }
      }
    }
    out.push({ s, e, at: m.index, to })
    re.lastIndex = to
  }
  const rest = out.reduce((t, r) => t.slice(0, r.at) + ' '.repeat(r.to - r.at) + t.slice(r.to), text)
  return { out, rest }
}

const TIME_RANGE = /\b(\d{1,2})(?::(\d{2}))?\s*(?:([ap])\.?m\b\.?)?\s*(?:-|–|—|to)\s*(\d{1,2})(?::(\d{2}))?\s*(?:([ap])\.?m\b\.?)?/gi
const TIME_ONE = /\b(\d{1,2})(?::(\d{2}))?\s*(?:([ap])\.?m\b\.?)?/gi
const mins = (h: number, m: string | undefined, mer: string | undefined) => (mer ? (h % 12) + (mer.toLowerCase() === 'p' ? 12 : 0) : h) * 60 + +(m ?? 0)
const okTime = (h: number, m: string | undefined, mer: string | undefined) => (mer ? h >= 1 && h <= 12 : h <= 23) && +(m ?? 0) < 60

/** Start and end as minutes after midnight. A time needs a colon or a meridiem, so "27 - 29" is never one. */
function timeOf(text: string): [number, number] | null {
  for (const r of text.matchAll(TIME_RANGE)) {
    if (!(r[2] || r[3] || r[5] || r[6]) || !okTime(+r[1], r[2], r[3]) || !okTime(+r[4], r[5], r[6])) continue
    let sm = r[3] ?? r[6], em = r[6] ?? r[3]
    if (!r[3] && r[6] && mins(+r[1], r[2], sm) > mins(+r[4], r[5], em)) sm = 'a'
    const s = mins(+r[1], r[2], sm)
    const e = mins(+r[4], r[5], em)
    return [s, e > s ? e : s + 60]
  }
  for (const r of text.matchAll(TIME_ONE)) {
    if ((r[2] || r[3]) && okTime(+r[1], r[2], r[3])) { const s = mins(+r[1], r[2], r[3]); return [s, s + 60] }
  }
  return null
}

const dayOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** The next date in a document, as a calendar event. Offered for tickets and passes, and for other documents only when the date is still ahead; never for receipts or gift cards. */
export function calendarEvent(doc: Doc, pages?: Page[], now = new Date()): CalendarEvent | null {
  const type = cardShape(doc)
  if (type === 'gift_card' || type === 'receipt') return null
  const lines = pages?.flatMap((p) => p.lines.map((l) => l.text)) ?? []
  const others = lines.length ? lines : doc.searchText ? [doc.searchText] : []
  let src = doc.fields?.Date ? [doc.fields.Date] : []
  let found = src.flatMap((t) => scan(t).out.map((r) => ({ r, t })))
  if (!found.length) { src = others; found = src.flatMap((t) => scan(t).out.map((r) => ({ r, t }))) }
  if (!found.length) return null

  const today = dayOf(now)
  const years = [today.getFullYear() - 1, today.getFullYear(), today.getFullYear() + 1]
  const spans = found.map(({ r, t }) => {
    const span = (y: number) => {
      const s = new Date(r.s.y ?? y, r.s.m, r.s.d)
      let e = new Date(r.e.y ?? r.s.y ?? y, r.e.m, r.e.d)
      if (e < s && r.e.y === undefined) e = new Date(s.getFullYear() + 1, r.e.m, r.e.d)
      return { s, e, t }
    }
    return r.s.y !== undefined ? span(r.s.y) : years.map(span).find((x) => x.e >= today) ?? span(years[2])
  })
  const live = spans.filter((x) => x.e >= today)
  const eff = (x: (typeof spans)[number]) => (x.s > today ? x.s : today)
  const pick = live.length ? live.reduce((a, b) => (eff(b) < eff(a) ? b : a)) : spans[0]
  const start = live.length ? eff(pick) : pick.s
  if (type !== 'ticket_or_pass' && !(start > today)) return null

  // ponytail: first time found; weekday-specific hours (Fri & Sat) need a weekday parser
  const time = (doc.fields?.Time ? timeOf(doc.fields.Time) : null) ?? timeOf(scan(pick.t).rest) ?? others.map((t) => timeOf(scan(t).rest)).find(Boolean) ?? null
  const seat = doc.fields?.Seat
  return {
    title: doc.fields?.Event || doc.title || 'Document',
    start: time ? new Date(start.getFullYear(), start.getMonth(), start.getDate(), 0, time[0]) : start,
    end: time ? new Date(start.getFullYear(), start.getMonth(), start.getDate(), 0, time[1]) : new Date(pick.e.getFullYear(), pick.e.getMonth(), pick.e.getDate() + 1),
    allDay: !time,
    details: [pick.t.trim().slice(0, 300), seat && `Seat ${seat}`].filter(Boolean).join('\n'),
    ...((doc.fields?.Location || doc.fields?.Venue) && { location: doc.fields.Location || doc.fields.Venue }),
  }
}

const p2 = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`
const local = (d: Date) => `${ymd(d)}T${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`

/** Google Calendar's prefilled event page. Local floating times (no Z, no ctz). */
export function googleCalendarUrl(e: CalendarEvent): string {
  const f = e.allDay ? ymd : local
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${f(e.start)}/${f(e.end)}`, details: e.details })
  if (e.location) q.set('location', e.location)
  return `https://calendar.google.com/calendar/render?${q}`
}

const utf8 = new TextEncoder()
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
/** RFC 5545 line folding: at most 75 octets per line, continuation lines start with a space, never splitting a character. */
function fold(line: string) {
  const out: string[] = []
  let cur = '', n = 0
  for (const ch of line) {
    const b = utf8.encode(ch).length
    if (n + b > 75) { out.push(cur); cur = ' '; n = 1 }
    cur += ch; n += b
  }
  return [...out, cur].join('\r\n')
}

/** An iCalendar (.ics) file for one event. */
export function icsFile(e: CalendarEvent): string {
  const f = e.allDay ? (d: Date) => `;VALUE=DATE:${ymd(d)}` : (d: Date) => `:${local(d)}`
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//kSnap//Calendar//EN', 'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@ksnap`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART${f(e.start)}`, `DTEND${f(e.end)}`,
    `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.details)}`,
    ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
    'END:VEVENT', 'END:VCALENDAR',
  ].map(fold).join('\r\n') + '\r\n'
}
