import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { vi } from 'vitest'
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

const hwPages = [
  pg('p1', 0, [ln('1', 'printed', 'Q one'), ln('1', 'handwritten', 'a'), ln('2', 'printed', 'Q two'), ln('3', 'printed', 'Q three')], 'homework'),
]
const hwDoc: Doc = { ...doc, title: 'Truth tables', subject: 'Homework', fields: { Subject: 'Discrete mathematics', Assignment: 'Set 2' } }

describe('TypeView homework strip', () => {
  it('shows subject, assignment and the questions answered count in mono', () => {
    render(<TypeView type="homework" doc={hwDoc} pages={hwPages} />)
    expect(screen.getByLabelText('Subject')).toHaveProperty('value', 'Discrete mathematics')
    expect(screen.getByLabelText('Assignment')).toHaveProperty('value', 'Set 2')
    const count = screen.getByText('1 of 3')
    expect(count.className).toContain('font-mono')
    expect(screen.getByText('Questions answered')).toBeTruthy()
  })
  it('is a ruled strip with no fill', () => {
    render(<TypeView type="homework" doc={hwDoc} pages={hwPages} />)
    const c = screen.getByLabelText('Homework header').className
    expect(c).toContain('border-y')
    expect(c).toContain('border-border')
    expect(c.split(' ').some((k) => k.startsWith('bg-'))).toBe(false)
  })
  it('shows a muted Not found placeholder for a missing field', () => {
    render(<TypeView type="homework" doc={{ ...hwDoc, fields: {} }} pages={hwPages} />)
    const input = screen.getByLabelText('Subject') as HTMLInputElement
    expect(input.value).toBe('')
    expect(input.placeholder).toBe('Not found')
  })
  it('saves the new map on blur and on Enter, and not when nothing changed', () => {
    const onFields = vi.fn()
    render(<TypeView type="homework" doc={hwDoc} pages={hwPages} onFields={onFields} />)
    const subject = screen.getByLabelText('Subject')
    fireEvent.blur(subject)
    expect(onFields).not.toHaveBeenCalled()
    fireEvent.change(subject, { target: { value: 'Logic' } })
    fireEvent.blur(subject)
    expect(onFields).toHaveBeenLastCalledWith({ Subject: 'Logic', Assignment: 'Set 2' })
    const a = screen.getByLabelText('Assignment')
    a.focus()
    fireEvent.change(a, { target: { value: 'Set 3' } })
    fireEvent.keyDown(a, { key: 'Enter' })
    expect(onFields).toHaveBeenCalledTimes(2)
    expect(onFields).toHaveBeenLastCalledWith({ Subject: 'Logic', Assignment: 'Set 3' })
  })
  it('keeps typed text when the document updates underneath', () => {
    const { rerender } = render(<TypeView type="homework" doc={hwDoc} pages={hwPages} />)
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Typing' } })
    rerender(<TypeView type="homework" doc={{ ...hwDoc, fields: { Subject: 'From cloud', Assignment: 'Set 2' } }} pages={hwPages} />)
    expect(screen.getByLabelText('Subject')).toHaveProperty('value', 'Typing')
  })
  it('follows a live update while untouched', () => {
    const { rerender } = render(<TypeView type="homework" doc={{ ...hwDoc, fields: {} }} pages={hwPages} />)
    rerender(<TypeView type="homework" doc={hwDoc} pages={hwPages} />)
    expect(screen.getByLabelText('Subject')).toHaveProperty('value', 'Discrete mathematics')
  })
  it('uses 44px inputs on touch and renders only for homework', () => {
    const { container, rerender } = render(<TypeView type="homework" doc={hwDoc} pages={hwPages} />)
    expect(screen.getByLabelText('Subject').className).toContain('h-11')
    for (const t of ['receipt', 'gift_card', 'ticket_or_pass', 'other'] as const) {
      rerender(<TypeView type={t} doc={hwDoc} pages={hwPages} />)
      expect(container.firstChild).toBeNull()
    }
  })
})

describe('DocumentScreen homework', () => {
  it('shows the strip above the pages and passes only cleaned fields to onFields', () => {
    const onFields = vi.fn()
    const { container } = render(<MemoryRouter><DocumentScreen doc={hwDoc} pages={hwPages} photos={{}} device="unavailable" onFields={onFields} /></MemoryRouter>)
    expect(container.querySelector('main [aria-label="Homework header"]')).toBeTruthy()
    const subject = within(container.querySelector('main')!).getByLabelText('Subject')
    fireEvent.change(subject, { target: { value: 'unknown' } })
    fireEvent.blur(subject)
    expect(onFields).toHaveBeenCalledWith({ Assignment: 'Set 2' })
  })
  it('shows no strip for other types', () => {
    const { container } = render(<MemoryRouter><DocumentScreen doc={hwDoc} pages={hwPages.map((p) => ({ ...p, docType: 'receipt' as const }))} photos={{}} device="unavailable" /></MemoryRouter>)
    expect(container.querySelector('[aria-label="Homework header"]')).toBeNull()
  })
})

describe('PrintView homework', () => {
  it('prints the strip values under the title line', () => {
    const { container } = render(<PrintView type="homework" doc={hwDoc} pages={hwPages} />)
    const strip = container.querySelector('[aria-label="Homework header"]')!
    expect(strip.textContent).toContain('Discrete mathematics')
    expect(strip.textContent).toContain('Set 2')
    expect(strip.textContent).toContain('1 of 3')
  })
  it('prints no strip for other types', () => {
    const { container } = render(<PrintView type="other" doc={hwDoc} pages={hwPages} />)
    expect(container.querySelector('[aria-label="Homework header"]')).toBeNull()
  })
})
