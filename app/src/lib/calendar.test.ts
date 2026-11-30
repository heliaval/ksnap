import { describe, expect, it } from 'vitest'
import { calendarEvent, googleCalendarUrl, icsFile, type CalendarEvent } from './calendar'
import type { Doc, Page } from './types'

const doc = (over: Partial<Doc> = {}): Doc => ({ id: 'd1', title: 'Volunteer Ticket - Admit One', subject: '', titleUserSet: false, titleSource: 'cloud', pageCount: 1, tags: [], docType: 'ticket_or_pass', updatedAt: new Date(2026, 10, 1), ...over })
const page = (...texts: string[]): Page => ({ id: 'p1', index: 0, status: 'done', error: null, model: null, readMs: null, groupSuggestion: null, lines: texts.map((text) => ({ text, kind: 'printed', label: '' })) as Page['lines'] })
const TICKET = ['Volunteer Ticket - Admit One', '2026 Magical Forest', 'Valid Nov 27 - 29 | Dec 3 - Jan 1 | Sun. thru Thurs 5:30 - 9:30 p.m., Fri & Sat ...']
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h)
const q = (e: CalendarEvent) => new URL(googleCalendarUrl(e)).searchParams
const ticket = (now: Date) => calendarEvent(doc(), [page(...TICKET)], now)!
const dates = (d: Partial<Doc>, now = at(2026, 11, 29), pages?: Page[]) => { const e = calendarEvent(doc(d), pages, now); return e && q(e).get('dates') }

describe('calendarEvent', () => {
  it('1: the ticket, upcoming', () => {
    const e = ticket(at(2026, 11, 20))
    expect(e.start).toEqual(new Date(2026, 10, 27, 17, 30))
    expect(e.end).toEqual(new Date(2026, 10, 27, 21, 30))
    expect(e.allDay).toBe(false)
    expect(e.title).toBe('Volunteer Ticket - Admit One')
    expect(q(e).get('dates')).toBe('20261127T173000/20261127T213000')
    expect(e.details).toContain('Valid Nov 27 - 29 | Dec 3 - Jan 1')
  })
  it('2: Event field is the title', () => {
    expect(calendarEvent(doc({ fields: { Event: '2026 Magical Forest' } }), [page(...TICKET)], at(2026, 11, 20))!.title).toBe('2026 Magical Forest')
  })
  it('3-7: picks the next valid day across ranges and years', () => {
    expect(ticket(at(2026, 11, 29)).start).toEqual(new Date(2026, 10, 29, 17, 30))
    expect(ticket(at(2026, 11, 30)).start).toEqual(new Date(2026, 11, 3, 17, 30))
    expect(ticket(at(2026, 12, 20)).start).toEqual(new Date(2026, 11, 20, 17, 30))
    expect(ticket(at(2027, 1, 1)).start).toEqual(new Date(2027, 0, 1, 17, 30))
    expect(ticket(at(2027, 1, 2)).start).toEqual(new Date(2027, 10, 27, 17, 30))
  })
  it('8: a date range without a time is all-day with an exclusive end', () => {
    const e = calendarEvent(doc({ fields: { Date: 'Nov 27 - 29' } }), undefined, at(2026, 11, 20))!
    expect(e.allDay).toBe(true)
    expect(q(e).get('dates')).toBe('20261127/20261130')
  })
  it('9: Date and Time fields', () => {
    expect(dates({ fields: { Date: 'Dec 3', Time: '7 PM' } })).toBe('20261203T190000/20261203T200000')
  })
  it.each([
    ['5:30 - 9 p.m.', '20261203T173000/20261203T210000'],
    ['10:30 a.m. - 12:15 p.m.', '20261203T103000/20261203T121500'],
    ['11 - 1 p.m.', '20261203T110000/20261203T130000'],
    ['7:30pm - 10pm', '20261203T193000/20261203T220000'],
    ['19:00', '20261203T190000/20261203T200000'],
  ])('10: time %s', (Time, want) => {
    expect(dates({ fields: { Date: 'Dec 3', Time } })).toBe(want)
  })
  it('11: homework due date from page text', () => {
    expect(dates({ docType: 'homework' }, at(2026, 11, 29), [page('Math', 'Due Dec 5')])).toBe('20261205/20261206')
  })
  it('12: written years are kept; ISO and US numeric parse; past non-tickets are not offered', () => {
    expect(dates({ fields: { Date: '11/02/2026' } })).toBe('20261102/20261103')
    expect(dates({ docType: 'homework', fields: { Date: '2026-12-03' } })).toBe('20261203/20261204')
    expect(dates({ docType: 'homework', fields: { Date: '12/03/2026' } })).toBe('20261203/20261204')
    expect(dates({ docType: 'homework', fields: { Date: '11/02/2026' } })).toBeNull()
    expect(dates({ docType: 'receipt', fields: { Date: '12/03/2026' } })).toBeNull()
  })
  it('13: 1/2 and 3/4 are not dates', () => {
    expect(dates({ docType: 'homework' }, at(2026, 11, 29), [page('Do 1/2 and 3/4 of it')])).toBeNull()
  })
  it('14: "Nov 27 - 29" alone never yields a time', () => {
    expect(calendarEvent(doc(), [page('Nov 27 - 29')], at(2026, 11, 20))!.allDay).toBe(true)
  })
  it('15: gift cards get none', () => {
    expect(dates({ docType: 'gift_card', fields: { Expiry: 'Dec 31, 2027', Date: 'Dec 31, 2027' } })).toBeNull()
  })
  it('16: no date is null; searchText is the fallback', () => {
    expect(calendarEvent(doc(), [page('hello')], at(2026, 11, 20))).toBeNull()
    expect(dates({ searchText: 'Valid Dec 3 5:30 - 9:30 p.m.' })).toBe('20261203T173000/20261203T213000')
  })
  it('seat goes to details; location from Venue', () => {
    const e = calendarEvent(doc({ fields: { Date: 'Dec 3', Seat: 'A12', Venue: 'The Forest' } }), undefined, at(2026, 11, 20))!
    expect(e.details).toBe('Dec 3\nSeat A12')
    expect(e.location).toBe('The Forest')
  })
})

describe('googleCalendarUrl', () => {
  it('17: builds the template link', () => {
    const e = { title: 'A & B', start: at(2026, 12, 3, 19), end: at(2026, 12, 3, 20), allDay: false, details: 'x\ny=z' }
    const u = new URL(googleCalendarUrl(e))
    expect(u.origin + u.pathname).toBe('https://calendar.google.com/calendar/render')
    expect(u.searchParams.get('action')).toBe('TEMPLATE')
    expect(u.searchParams.get('text')).toBe('A & B')
    expect(u.searchParams.get('details')).toBe('x\ny=z')
    expect(u.searchParams.has('location')).toBe(false)
    expect(u.searchParams.get('dates')).not.toContain('Z')
    expect(q({ ...e, location: 'Here' }).get('location')).toBe('Here')
  })
})

describe('icsFile', () => {
  const e: CalendarEvent = { title: 'Show; me, \\ now', start: at(2026, 12, 3, 19), end: at(2026, 12, 3, 20), allDay: false, details: 'line1\nline2', location: 'Room 1' }
  it('has the required properties, CRLF and no BOM', () => {
    const s = icsFile(e)
    expect(s.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(s.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(s.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
    const lines = s.split('\r\n')
    expect(lines.slice(0, 2)).toEqual(['BEGIN:VCALENDAR', 'VERSION:2.0'])
    expect(lines).toContain('BEGIN:VEVENT')
    expect(lines).toContain('END:VEVENT')
    expect(lines.some((l) => l.startsWith('PRODID:'))).toBe(true)
    expect(lines.some((l) => /^UID:.+/.test(l))).toBe(true)
    expect(lines.some((l) => /^DTSTAMP:\d{8}T\d{6}Z$/.test(l))).toBe(true)
    expect(lines).toContain('DTSTART:20261203T190000')
    expect(lines).toContain('DTEND:20261203T200000')
    expect(lines).toContain('LOCATION:Room 1')
  })
  it('escapes backslash, semicolon, comma and newlines', () => {
    const s = icsFile(e)
    expect(s).toContain('SUMMARY:Show\\; me\\, \\\\ now\r\n')
    expect(s).toContain('DESCRIPTION:line1\\nline2\r\n')
  })
  it('all-day uses VALUE=DATE and omits an unset location', () => {
    const s = icsFile({ ...e, allDay: true, location: undefined, start: at(2026, 11, 27, 0), end: at(2026, 11, 30, 0) })
    expect(s).toContain('DTSTART;VALUE=DATE:20261127\r\n')
    expect(s).toContain('DTEND;VALUE=DATE:20261130\r\n')
    expect(s).not.toContain('LOCATION')
  })
  it('folds long lines at 75 octets and unfolds back', () => {
    const long = 'é'.repeat(100) + ' ' + 'word '.repeat(40)
    const s = icsFile({ ...e, details: long })
    const raw = s.split('\r\n')
    expect(raw.every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true)
    expect(raw.some((l) => l.startsWith(' '))).toBe(true)
    expect(s.replace(/\r\n /g, '')).toContain('DESCRIPTION:' + long)
  })
})
