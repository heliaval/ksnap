import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

const seen = vi.hoisted(() => ({ props: [] as Record<string, unknown>[] }))
vi.mock('@/components/ui/tear-ticket', async () => {
  const actual = await vi.importActual<typeof import('@/components/ui/tear-ticket')>('@/components/ui/tear-ticket')
  const Real = actual.default
  return { default: (p: Record<string, unknown>) => { seen.props.push(p); return <Real {...p} /> } }
})
import TicketCard from './TicketCard'
import type { Doc } from '@/lib/types'

const doc = (extra: Partial<Doc> = {}): Doc => ({ id: 't1', title: 'Harbor Line day pass', subject: 'Ticket', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: [], docTypeUser: 'ticket_or_pass', fields: { Date: 'Dec 6', Time: '9:30 AM', Seat: 'B14' }, updatedAt: new Date('2026-11-22T15:00:00'), ...extra })
const show = (d: Doc) => render(<MemoryRouter><TicketCard doc={d} /></MemoryRouter>)
const media = (fine: boolean, reduce: boolean) => Object.defineProperty(window, 'matchMedia', {
  value: (q: string) => ({ matches: q.includes('pointer: fine') ? fine : q.includes('reduce') ? reduce : false, addEventListener() {}, removeEventListener() {} }),
  configurable: true,
})
const lastProps = () => seen.props[seen.props.length - 1]

beforeAll(() => { vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} }) })
beforeEach(() => { seen.props = []; media(true, false) })
afterEach(cleanup)

describe('TicketCard', () => {
  it('fills the stub with the ticket date, else the document date, never blank', () => {
    show(doc({ fields: { Date: '2026-12-06' } }))
    expect(document.querySelector('[data-stub-date]')!.textContent).toBe('Dec 6')
    cleanup()
    show(doc({ fields: {} }))
    expect(document.querySelector('[data-stub-date]')!.textContent).toBe('Nov 22')
  })
  it('offers Add to Google Calendar as an icon link on the stub, without opening the card', () => {
    show(doc({ fields: { Date: 'Dec 6, 2099', Time: '9:30 AM' } }))
    const a = screen.getByRole('button', { name: 'Add Harbor Line day pass to Google Calendar' })
    expect(a.getAttribute('href')).toContain('https://calendar.google.com/calendar/render')
    expect(a.getAttribute('target')).toBe('_blank')
    cleanup()
    show(doc({ fields: {} }))
    expect(screen.queryByRole('button', { name: /Google Calendar/ })).toBeNull()
  })
  it('links the body to its document', () => {
    show(doc())
    expect(screen.getByRole('link', { name: 'Open Harbor Line day pass' }).getAttribute('href')).toBe('/docs/t1')
  })
  it('keeps the stub out of the tab order and the accessibility tree', () => {
    show(doc())
    const stub = document.querySelector('[role="button"]')!
    expect(stub.getAttribute('tabindex')).toBe('-1')
    expect(stub.getAttribute('aria-hidden')).toBe('true')
    expect(lastProps().keyboard).toBe(false)
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('tilts across the ticket bounds on a fine pointer', () => {
    show(doc())
    expect(lastProps().tilt).toBe(true)
    expect(lastProps().tiltReach).toBe(120)
    expect(lastProps().border).toBe(true)
  })
  it('stands as a landscape ticket with the stub on the right', () => {
    show(doc())
    expect((lastProps().width as number) / (lastProps().height as number)).toBeCloseTo(960 / 384)
    expect(lastProps().orientation).toBe('horizontal')
    expect(lastProps().stubSize).toBe(200)
    expect(document.querySelector('[data-orientation="horizontal"]')).toBeTruthy()
  })
  it('the ticket spans two columns at the shared card height and has a light', () => {
    show(doc())
    const card = document.querySelector('[data-shape="ticket_or_pass"]')!
    expect(card.className).toContain('sm:col-span-2')
    expect(card.innerHTML).toContain('h-(--card-h)')
    expect(document.querySelector('[data-cursor-light]')).toBeTruthy()
  })
  it.each([['coarse pointer', false, false], ['reduced motion', true, true]])('is flat with %s', (_n, fine, reduce) => {
    media(fine, reduce)
    show(doc())
    expect(lastProps().tilt).toBe(false)
  })
  it('puts the thumbnail in the photo area, else the K mark', () => {
    show(doc({ thumb: 'data:image/jpeg;base64,AA' }))
    expect(document.querySelector('img[src="data:image/jpeg;base64,AA"]')!.className).toContain('object-contain')
    cleanup()
    show(doc())
    expect(document.querySelector('img[src="data:image/jpeg;base64,AA"]')).toBeNull()
    expect(document.querySelector('img[src*="svg"]')).toBeTruthy()
  })
  it('sets date and seat in mono, and shows nothing for missing fields', () => {
    show(doc())
    expect(screen.getAllByText('Dec 6').some((e) => e.className.includes('font-mono'))).toBe(true)
    expect(screen.getByText(/Seat B14/).className).toContain('font-mono')
    cleanup()
    show(doc({ fields: undefined }))
    expect(screen.queryByText(/Seat/)).toBeNull()
  })
})
