import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import DocumentScreen from '@/screens/DocumentScreen'
import PrintView from './PrintView'
import TypeView from './TypeView'
import type { Doc, Line, Page } from '@/lib/types'

afterEach(cleanup)

const ln = (label: string, kind: Line['kind'], text: string): Line => ({ label, kind, text, render: 'ok', fix: null, edited: false })
const pg = (id: string, index: number, lines: Line[], docType: Page['docType'] = 'sticky_note'): Page =>
  ({ id, index, status: 'done', error: null, lines, model: 'cloud', readMs: 1, groupSuggestion: null, docType })
const doc: Doc = { id: 'd', title: 'Reminders', subject: 'Note', titleUserSet: false, titleSource: 'device', pageCount: 2, tags: ['reminder', 'errands'], updatedAt: new Date('2026-11-29') }
const pages = [
  pg('p1', 0, [ln('1', 'handwritten', 'Call the dentist'), ln('2', 'printed', 'Buy stamps'), ln('2', 'handwritten', 'Ask for a pack of ten')]),
  pg('p2', 1, [ln('', 'handwritten', 'Return library books')]),
]

describe('TypeView sticky note', () => {
  it('renders one note per page, with the page lines', () => {
    render(<TypeView type="sticky_note" doc={doc} pages={pages} />)
    const notes = screen.getAllByLabelText('Sticky note')
    expect(notes).toHaveLength(2)
    expect(notes[0].textContent).toContain('Call the dentist')
    expect(notes[0].textContent).toContain('Ask for a pack of ten')
    expect(notes[1].textContent).toContain('Return library books')
  })
  it('uses the accent fill, a hairline border, a square max-width and no shadow or tilt', () => {
    render(<TypeView type="sticky_note" doc={doc} pages={pages} />)
    const c = screen.getAllByLabelText('Sticky note')[0].className
    for (const k of ['bg-accent', 'border-border', 'aspect-square', 'max-w-[22rem]', 'rounded-[6px]']) expect(c).toContain(k)
    expect(c).not.toMatch(/shadow|rotate/)
  })
  it('separates label groups with one hairline and keeps printed and handwritten weights', () => {
    render(<TypeView type="sticky_note" doc={doc} pages={pages} />)
    const note = screen.getAllByLabelText('Sticky note')[0]
    expect(note.querySelectorAll('.border-t')).toHaveLength(1)
    expect(screen.getByText('Buy stamps').closest('p')!.className).toContain('text-muted-foreground')
    expect(screen.getByText('Call the dentist').closest('p')!.className).toContain('text-foreground')
  })
  it('shows the tags under the notes', () => {
    render(<TypeView type="sticky_note" doc={doc} pages={pages} />)
    expect(screen.getByLabelText('Tags').textContent).toContain('errands')
  })
  it('renders nothing for other types and for pages that are not done', () => {
    const { container, rerender } = render(<TypeView type="other" doc={doc} pages={pages} />)
    expect(container.firstChild).toBeNull()
    rerender(<TypeView type="sticky_note" doc={doc} pages={[{ ...pages[0], status: 'reading', lines: [] }]} />)
    expect(screen.queryByLabelText('Sticky note')).toBeNull()
  })
})

const screenFor = (d: Doc, p: Page[]) =>
  render(<MemoryRouter><DocumentScreen doc={d} pages={p} photos={{}} device="unavailable" /></MemoryRouter>)

describe('DocumentScreen type view', () => {
  it('shows the note when the effective type is sticky_note', () => {
    const { container } = screenFor(doc, pages)
    const main = container.querySelector('main')!
    expect(main.querySelectorAll('[aria-label="Sticky note"]')).toHaveLength(2)
  })
  it('shows no note for other types', () => {
    const { container } = screenFor(doc, pages.map((p) => ({ ...p, docType: 'receipt' as const })))
    expect(container.querySelector('[aria-label="Sticky note"]')).toBeNull()
  })
  it('follows the Show as override', () => {
    const { container } = screenFor({ ...doc, docTypeUser: 'other' }, pages)
    expect(container.querySelector('[aria-label="Sticky note"]')).toBeNull()
  })
})

describe('PrintView sticky note', () => {
  it('prints the note card and not the grouped line list', () => {
    const { container } = render(<PrintView type="sticky_note" doc={doc} pages={pages} />)
    expect(container.querySelectorAll('[aria-label="Sticky note"]')).toHaveLength(2)
    expect(container.querySelector('section.grid')).toBeNull()
  })
  it('keeps the grouped list for other types', () => {
    const { container } = render(<PrintView type="other" doc={doc} pages={pages} />)
    expect(container.querySelector('[aria-label="Sticky note"]')).toBeNull()
    expect(container.querySelector('section.grid')).toBeTruthy()
  })
})
