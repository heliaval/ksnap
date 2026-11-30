import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import DocGrid from './DocGrid'
import { CARD_H, TILT } from './DocCard'
import type { Doc } from '@/lib/types'

const mk = (id: string, title: string, extra: Partial<Doc> = {}): Doc => ({ id, title, subject: 'x', titleUserSet: false, titleSource: 'device', pageCount: 2, tags: ['food', 'tagchip'], updatedAt: new Date('2026-11-22T15:00:00'), ...extra })
const show = (docs: Doc[], below: (id: string) => React.ReactNode = () => undefined, sample?: Doc) =>
  render(<MemoryRouter><DocGrid docs={docs} below={below} sample={sample} /></MemoryRouter>)
const shape = (s: string) => document.querySelector(`[data-shape="${s}"]`)!

beforeAll(() => { vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} }) })
afterEach(cleanup)

describe('DocGrid', () => {
  it('a ticket spans two columns and shows its picture', () => {
    show([mk('t', 'Harbor Line day pass', { docTypeUser: 'ticket_or_pass', thumb: 'data:image/jpeg;base64,AA', fields: { Date: 'Dec 6' } })])
    expect(shape('ticket_or_pass').className).toContain('sm:col-span-2')
    expect(shape('ticket_or_pass').querySelector('img')).toBeTruthy()
  })
  it('every ticket, past the 3D cap too, spans two columns at the shared row height with the stub on the right', () => {
    show(Array.from({ length: 6 }, (_, i) => mk('t' + i, 'Pass ' + i, { docTypeUser: 'ticket_or_pass', fields: { Date: 'Nov 27' } })))
    const tickets = document.querySelectorAll('[data-shape="ticket_or_pass"]')
    expect(tickets).toHaveLength(6)
    for (const t of tickets) {
      expect(t.className).toContain('sm:col-span-2') // two columns wide, one row tall: landscape
      expect(t.querySelector('[data-stub-date]')!.textContent).toBe('Nov 27')
    }
    const flat = tickets[5]
    expect(flat.querySelector('a')!.className).toContain(CARD_H)
    const stub = flat.querySelector('[data-stub-date]')!.parentElement!
    expect(stub.className).toContain('border-l-2')
    expect(stub.previousElementSibling).toBeTruthy() // the face comes first, the stub sits on its right
  })
  it('other types get their own shape and no tag chips', () => {
    show([mk('r', 'Corner Cafe', { docTypeUser: 'receipt', thumb: 'data:image/jpeg;base64,AA' }), mk('s', 'Note', { docTypeUser: 'sticky_note' }), mk('h', 'Chem', { docTypeUser: 'homework' })])
    for (const s of ['receipt', 'sticky_note', 'homework']) expect(shape(s)).toBeTruthy()
    expect(screen.queryByText('tagchip')).toBeNull()
  })
  it('a gift card never shows its photo or a long digit run', () => {
    show([mk('g', 'Card 4111 1111 1111 1111', { docTypeUser: 'gift_card', thumb: 'data:image/jpeg;base64,AA' })])
    const card = shape('gift_card')
    expect(card.querySelector('img')).toBeNull()
    expect(card.textContent).not.toMatch(/\d{4}/)
    expect(card.querySelector('a')!.getAttribute('aria-label')).not.toMatch(/\d{4}/)
    expect(screen.getByTestId('thumb-masked')).toBeTruthy()
  })
  it('each card links to its document', () => {
    show([mk('a', 'Alpha'), mk('b', 'Beta')])
    expect(screen.getByRole('link', { name: 'Open Alpha' }).getAttribute('href')).toBe('/docs/a')
    expect(screen.getByRole('link', { name: 'Open Beta' }).getAttribute('href')).toBe('/docs/b')
  })
  it('a suggestion sits outside the link and widens the card', () => {
    show([mk('a', 'Alpha')], () => <p>Suggest here</p>)
    const note = screen.getByText('Suggest here')
    expect(note.closest('a')).toBeNull()
    expect(document.querySelector('[data-shape]')!.contains(note)).toBe(true)
    expect(document.querySelector('[data-shape]')!.className).toContain('lg:col-span-2')
  })
  it('three per row on desktop, packed densely inside a size container', () => {
    show([mk('a', 'Alpha')])
    const grid = screen.getByTestId('doc-grid')
    expect(grid.className).toContain('lg:grid-cols-3')
    expect(grid.className).toContain('grid-flow-row-dense')
    expect(grid.className).toContain('--card-h')
    expect(grid.parentElement!.className).toContain('@container')
  })
  it('no documents and no sample renders no cards', () => {
    show([])
    expect(document.querySelector('[data-shape]')).toBeNull()
    expect(screen.queryByText('Sample')).toBeNull()
  })
  it('a sample renders first, hidden from assistive tech, lit, with nothing focusable', () => {
    const sample = mk('tutorial-sample', 'Integral equation', { docTypeUser: 'sticky_note', pageCount: 1 })
    render(<MemoryRouter><DocGrid docs={[mk('a', 'Alpha')]} sample={sample} actions={(d) => <button>More for {d.title}</button>} /></MemoryRouter>)
    const first = document.querySelector('[data-shape]')!
    expect(first.closest('[data-testid="tutorial-sample"]')).toBeTruthy()
    expect(screen.getAllByText('Sample')).toHaveLength(1)
    const wrap = first.closest('[data-testid="tutorial-sample"]')!
    expect(wrap.hasAttribute('inert')).toBe(false)
    expect(wrap.getAttribute('aria-hidden')).toBe('true')
    expect(wrap.querySelector('[data-cursor-light]')).toBeTruthy()
    expect(wrap.querySelector('a, button, input, select, textarea, [tabindex]')).toBeNull()
    expect(screen.queryByRole('button', { name: 'More for Integral equation' })).toBeNull()
  })
  it('every flat card shares one height with no sheet behind it', () => {
    show(['receipt', 'sticky_note', 'homework', 'gift_card', 'other'].map((t, i) => mk(String(i), t, { docTypeUser: t as Doc['docTypeUser'], thumb: 'data:image/jpeg;base64,AA' })))
    for (const card of document.querySelectorAll('[data-shape]')) {
      expect(card.querySelector('a')!.className).toContain(CARD_H)
      expect(card.className).not.toContain('row-span')
      expect(card.innerHTML).not.toContain('before:')
    }
  })
  it('TILT leans only non-sheets', () => {
    expect(TILT).toEqual({ ticket_or_pass: 12, sticky_note: 6, receipt: 6, gift_card: 6, homework: 0, other: 0 })
  })
  it('every card shape carries the neutral light', () => {
    show([mk('r', 'Cafe', { docTypeUser: 'receipt' }), mk('h', 'Chem', { docTypeUser: 'homework' }), mk('s', 'Note', { docTypeUser: 'sticky_note' })], undefined, mk('tutorial-sample', 'Integral equation', { docTypeUser: 'sticky_note' }))
    for (const card of document.querySelectorAll('[data-shape]')) {
      const bg = (card.querySelector('[data-cursor-light]') as HTMLElement).style.background
      expect(bg).toContain('rgb(255 255 255 / 0.12)')
      expect(bg).not.toContain('0.28')
    }
  })
  it('fits the whole picture inside the sheet without drawing an edge over it', () => {
    show([mk('h', 'Chem', { docTypeUser: 'homework', thumb: 'data:image/jpeg;base64,AA' })])
    const card = screen.getByRole('link', { name: 'Open Chem' })
    const img = card.querySelector('img')!
    expect(img.className).toContain('object-contain')
    expect(img.className).not.toMatch(/border/)
    expect(card.querySelector('[data-cursor-light]')).toBeTruthy()
  })
  it('keeps a Volunteer Ticket filed as Homework until the saved view changes', () => {
    const ticket = mk('t', 'Volunteer Ticket', { subject: 'Ticket', docType: 'homework' })
    const older = mk('old', 'Older document')
    const grid = (doc: Doc) => (
      <MemoryRouter>
        <DocGrid docs={[doc, older]} actions={(d) => <button>More for {d.title}</button>} />
      </MemoryRouter>
    )
    const { rerender } = render(grid(ticket))
    expect(shape('homework').textContent).toContain('Volunteer Ticket')

    rerender(grid({ ...ticket, docTypeUser: 'ticket_or_pass' }))
    expect(shape('homework')).toBeNull()
    expect(shape('ticket_or_pass').textContent).toContain('Volunteer Ticket')
    const links = screen.getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/docs/t', '/docs/old'])
    expect(screen.getByRole('button', { name: 'More for Volunteer Ticket' }).closest('a')).toBeNull()
  })
  it('the label follows the cloud type', () => {
    show([mk('t', 'Concert', { subject: 'Other', docType: 'ticket_or_pass' }), mk('r', 'Cafe', { subject: 'Other', docType: 'receipt' })])
    expect(shape('ticket_or_pass')).toBeTruthy()
    expect(shape('receipt').textContent).toContain('Receipt')
    expect(shape('ticket_or_pass').textContent).not.toContain('Homework')
  })
  it('paper colour tints the inset print, the mat stays white, and ruling shows only without a picture', () => {
    show([mk('a', 'Pink', { docTypeUser: 'homework', paper: { color: 'pink', ruling: 'lined' } }), mk('b', 'Pic', { docTypeUser: 'homework', paper: { ruling: 'lined' }, thumb: 'data:image/jpeg;base64,AA' })])
    const pink = screen.getByRole('link', { name: 'Open Pink' })
    expect(pink.style.backgroundColor).toBe('')
    expect(pink.className).toContain('bg-card')
    expect((pink.querySelector('[data-ruling="lined"]')!.parentElement as HTMLElement).style.backgroundColor).toBe('rgb(244, 228, 226)')
    expect(screen.getByRole('link', { name: 'Open Pic' }).querySelector('[data-ruling]')).toBeNull()
  })
  it('a sticky note is a borderless square that stays one column wide with a suggestion', () => {
    show([mk('n', 'Integral', { docTypeUser: 'sticky_note', thumb: 'data:image/jpeg;base64,AA', paper: { color: 'pink' } })], () => <p>Suggest here</p>)
    const card = shape('sticky_note')
    expect(card.className).not.toContain('col-span')
    expect(card.contains(screen.getByText('Suggest here'))).toBe(true)
    const link = screen.getByRole('link', { name: 'Open Integral' })
    expect(link.className).toContain(CARD_H)
    expect(link.className).not.toMatch(/\bbg-card\b|border-input|\bp-2\.5\b/) // no white mat, no front edge
    const square = link.querySelector('[data-note-square]')!
    expect(square.className).toContain('aspect-square')
    expect(square.className).not.toContain('border-border') // no hairline frame
    expect(link.querySelector('img')!.className).toContain('object-cover')
    expect(link.querySelector('[data-cursor-light]')).toBeTruthy()
  })
  it('a sticky note without a photo fills its square with the paper ruling, mint by default', () => {
    show([mk('n', 'Plain', { docTypeUser: 'sticky_note', paper: { ruling: 'lined' } })])
    const square = screen.getByRole('link', { name: 'Open Plain' }).querySelector('[data-note-square]')!
    expect(square.className).toContain('bg-accent')
    expect(square.querySelector('[data-ruling="lined"]')).toBeTruthy()
  })
  it('keeps the ruling behind a text-only sticky note', () => {
    show([mk('note', 'Reminder', { docType: 'sticky_note', searchText: 'Bring the keys', paper: { ruling: 'dotted' } })])
    expect(screen.getByText('Bring the keys').closest('[data-ruling="dotted"]')).toBeTruthy()
  })
})

describe('Show scan on cards', () => {
  const grid = (docs: Doc[], onShowScan = vi.fn(), sample?: Doc) => {
    render(<MemoryRouter><DocGrid docs={docs} sample={sample} onShowScan={onShowScan} /></MemoryRouter>)
    return onShowScan
  }
  it('page, note, receipt and ticket cards have it; gift cards and the sample do not', () => {
    grid([mk('p', 'Chem', { docTypeUser: 'homework' }), mk('n', 'Note', { docTypeUser: 'sticky_note' }), mk('r', 'Cafe', { docTypeUser: 'receipt' }), mk('t', 'Pass', { docTypeUser: 'ticket_or_pass' }), mk('g', 'Gift', { docTypeUser: 'gift_card' })], vi.fn(), mk('s', 'Sample'))
    for (const t of ['Chem', 'Note', 'Cafe', 'Pass']) expect(screen.getByRole('button', { name: `Show scan of ${t}` }).getAttribute('title')).toBe('Show scan')
    expect(screen.getAllByRole('button', { name: /Show scan of/ })).toHaveLength(4)
  })
  it('clicking calls onShowScan with the doc and does not navigate', () => {
    const d = mk('p', 'Chem', { docTypeUser: 'homework' })
    const on = grid([d])
    const link = screen.getByRole('link', { name: 'Open Chem' })
    const click = vi.fn(); link.addEventListener('click', click)
    fireEvent.click(screen.getByRole('button', { name: 'Show scan of Chem' }))
    expect(on).toHaveBeenCalledWith(d)
    expect(click).not.toHaveBeenCalled()
  })
  it('Show scan and More share one centred row at one 44px size on every card face', () => {
    render(<MemoryRouter><DocGrid docs={['homework', 'receipt', 'sticky_note', 'other', 'ticket_or_pass'].map((t, i) => mk(String(i), t, { docTypeUser: t as Doc['docTypeUser'] }))} onShowScan={vi.fn()} actions={(d) => <button className="size-11">More for {d.title}</button>} /></MemoryRouter>)
    for (const t of ['homework', 'receipt', 'sticky_note', 'other', 'ticket_or_pass']) {
      const scan = screen.getByRole('button', { name: `Show scan of ${t}` })
      const row = scan.parentElement!
      expect(row.contains(screen.getByRole('button', { name: `More for ${t}` }))).toBe(true)
      expect(row.className).toMatch(/\bflex\b/)
      expect(row.className).toContain('items-center')
      expect(row.className).not.toContain('flex-col')
      expect(scan.className).toMatch(/\bsize-11\b/)
      expect(scan.className).not.toMatch(/\bsize-9\b/)
    }
  })
  it('every card root isolates its stacking, so its z-20 buttons never rise above the docked prompt bar', () => {
    render(<MemoryRouter><DocGrid docs={['homework', 'receipt', 'sticky_note', 'gift_card', 'ticket_or_pass'].map((t, i) => mk(String(i), t, { docTypeUser: t as Doc['docTypeUser'] }))} onShowScan={vi.fn()} actions={() => <button>More</button>} /></MemoryRouter>)
    const cards = document.querySelectorAll('[data-shape]')
    expect(cards).toHaveLength(5)
    for (const card of cards) expect(card.className).toMatch(/\bisolate\b/)
  })
  it('no button without onShowScan', () => {
    show([mk('p', 'Chem')])
    expect(screen.queryByRole('button', { name: /Show scan/ })).toBeNull()
  })
})
