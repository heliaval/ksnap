import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import type { Doc, Page } from '@/lib/types'
import CalendarButton, { calendarLink, CalendarMenuItem, CalendarMenuItems } from './CalendarButton'

const doc = (over: Partial<Doc> = {}): Doc => ({ id: 'd1', title: 'Volunteer Ticket - Admit One', subject: '', titleUserSet: false, titleSource: 'cloud', pageCount: 1, tags: [], docType: 'ticket_or_pass', updatedAt: new Date(), ...over })
const page = (...texts: string[]): Page => ({ id: 'p1', index: 0, status: 'done', error: null, model: null, readMs: null, groupSuggestion: null, lines: texts.map((text) => ({ text, kind: 'printed', label: '' })) as Page['lines'] })
// A far-off year keeps the date ahead whatever today is, so tests do not depend on the clock.
const dated = [page('Admit One', 'Valid Dec 3, 2099 7 PM')]

let created: Blob[]
let revoked: string[]
let clicked: { download: string; href: string }[]
beforeEach(() => {
  created = []; revoked = []; clicked = []
  URL.createObjectURL = vi.fn((b: Blob | MediaSource) => { created.push(b as Blob); return 'blob:ics-1' })
  URL.revokeObjectURL = vi.fn((u: string) => { revoked.push(u) })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { clicked.push({ download: this.download, href: this.href }) })
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers() })

describe('calendarLink', () => {
  it('is null without a date and a prefilled Google link with one, with the kSnap link in the details', () => {
    expect(calendarLink(doc(), [page('Admit One')])).toBeNull()
    const url = new URL(calendarLink(doc(), dated)!)
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render')
    expect(url.searchParams.get('dates')).toBe('20991203T190000/20991203T200000')
    expect(url.searchParams.get('details')).toContain(`Open in kSnap: ${location.origin}/docs/d1`)
  })
})

describe('CalendarButton', () => {
  it('renders nothing without a date', () => {
    const { container } = render(<CalendarButton doc={doc()} pages={[page('Admit One')]} variant="button" />)
    expect(container.firstChild).toBeNull()
  })
  it('button variant offers Google Calendar as a link that opens a new tab', async () => {
    render(<CalendarButton doc={doc()} pages={dated} variant="button" />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to calendar' }))
    const g = await screen.findByRole('menuitem', { name: 'Google Calendar' })
    expect(g.getAttribute('href')).toBe(calendarLink(doc(), dated))
    expect(g.getAttribute('target')).toBe('_blank')
    expect(g.getAttribute('rel')).toContain('noopener')
  })
  it('button variant downloads an .ics named after the event as text/calendar, then revokes the object URL', async () => {
    render(<CalendarButton doc={doc()} pages={dated} variant="button" />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to calendar' }))
    const item = await screen.findByRole('menuitem', { name: 'Apple / Outlook (.ics)' })
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    fireEvent.click(item)
    expect(revoked).toEqual([])
    expect(created).toHaveLength(1)
    expect(created[0].type).toMatch(/^text\/calendar/)
    expect(await created[0].text()).toContain('BEGIN:VEVENT')
    expect(clicked).toEqual([{ download: 'Volunteer Ticket - Admit One.ics', href: 'blob:ics-1' }])
    vi.runAllTimers()
    expect(revoked).toEqual(['blob:ics-1'])
  })
  it('icon variant is a named link and does not bubble to a clickable card', () => {
    const onCard = vi.fn()
    render(<div onClick={onCard}><CalendarButton doc={doc()} pages={dated} variant="icon" /></div>)
    const a = screen.getByLabelText('Add Volunteer Ticket - Admit One to Google Calendar')
    expect(a.getAttribute('href')).toBe(calendarLink(doc(), dated))
    fireEvent.click(a)
    expect(onCard).not.toHaveBeenCalled()
  })
})

describe('menu items', () => {
  const open = async (items: React.ReactNode) => {
    render(<DropdownMenu><DropdownMenuTrigger>More</DropdownMenuTrigger><DropdownMenuContent>{items}</DropdownMenuContent></DropdownMenu>)
    fireEvent.click(screen.getByRole('button', { name: 'More' }))
  }
  it('CalendarMenuItem opens the Google link in a new tab with noopener', async () => {
    const win = vi.spyOn(window, 'open').mockReturnValue(null)
    await open(<CalendarMenuItem doc={doc({ searchText: 'Valid Dec 3, 2099 7 PM' })} />)
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Google Calendar' }))
    expect(win).toHaveBeenCalledWith(expect.stringContaining('https://calendar.google.com/calendar/render'), '_blank', 'noopener,noreferrer')
  })
  it('CalendarMenuItems offers both choices and nothing without a date', async () => {
    await open(<CalendarMenuItems doc={doc({ searchText: 'Valid Dec 3, 2099 7 PM' })} />)
    await screen.findByRole('menuitem', { name: 'Google Calendar' })
    expect(screen.getByRole('menuitem', { name: 'Apple / Outlook (.ics)' })).toBeTruthy()
  })
  it('render nothing without a date', async () => {
    await open(<><CalendarMenuItem doc={doc()} /><CalendarMenuItems doc={doc()} /></>)
    await screen.findByRole('menu')
    expect(screen.queryByRole('menuitem')).toBeNull()
  })
})
