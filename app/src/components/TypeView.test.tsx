import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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
    for (const t of ['other'] as const) {
      rerender(<TypeView type={t} doc={hwDoc} pages={hwPages} />)
      expect(container.firstChild).toBeNull()
    }
  })
})

describe('DocumentScreen homework', () => {
  it('leads with the questions and answers and saves cleaned fields from Details', () => {
    const onFields = vi.fn()
    const { container } = render(<MemoryRouter><DocumentScreen doc={hwDoc} pages={hwPages} photos={{}} device="unavailable" onFields={onFields} /></MemoryRouter>)
    const overview = screen.getByRole('tabpanel', { name: 'Overview' })
    expect(overview.textContent).toContain('Set 2')
    expect(overview.querySelector('[aria-label="Homework header"]')).toBeNull()
    expect(within(overview).queryByLabelText('Assignment')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Details' }))
    const subject = within(container.querySelector('main')!).getByLabelText('Subject')
    fireEvent.change(subject, { target: { value: 'unknown' } })
    fireEvent.blur(subject)
    expect(onFields).toHaveBeenCalledWith({ Assignment: 'Set 2' }, ['Subject', 'Assignment'])
  })
  it('DocumentScreen passes the type keys to onFields', () => {
    const onFields = vi.fn()
    const rDoc: Doc = { ...hwDoc, docTypeUser: 'receipt', fields: {} }
    const { container } = render(<MemoryRouter><DocumentScreen doc={rDoc} pages={hwPages} photos={{}} device="unavailable" onFields={onFields} /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Details' }))
    const store = within(container.querySelector('main')!).getByLabelText('Store')
    fireEvent.change(store, { target: { value: 'X' } })
    fireEvent.blur(store)
    expect(onFields).toHaveBeenCalledWith({ Store: 'X' }, ['Store', 'Date', 'Total'])
  })
  it('shows no strip for other types', () => {
    const { container } = render(<MemoryRouter><DocumentScreen doc={hwDoc} pages={hwPages.map((p) => ({ ...p, docType: 'receipt' as const }))} photos={{}} device="unavailable" /></MemoryRouter>)
    expect(container.querySelector('[aria-label="Homework header"]')).toBeNull()
  })
})

describe('DocumentScreen parsed templates', () => {
  it.each([
    ['homework', 'Homework', { Assignment: 'Set 2' }],
    ['receipt', 'Receipt', { Store: 'Market', Total: '$4.25' }],
    ['ticket_or_pass', 'Pass or ticket', { Event: 'Ferry', Time: '9 AM', Seat: '14' }],
    ['other', 'Transcription', {}],
  ] as const)('renders %s source text once and in page order', (type, label, fields) => {
    const p1 = pg('p1', 0, [ln('15', 'printed', 'First prompt'), ln('', 'handwritten', 'First answer')], type)
    const p2 = pg('p2', 1, [ln('', 'printed', 'Second sheet note')], type)
    render(<MemoryRouter><DocumentScreen doc={{ ...hwDoc, docTypeUser: type, fields }} pages={[p2, p1]} photos={{}} device="unavailable" /></MemoryRouter>)
    const content = within(screen.getByRole('tabpanel', { name: 'Overview' }))
    expect(content.getByRole('region', { name: label })).toBeTruthy()
    const prompt = content.getByText('First prompt')
    const answer = content.getByText('First answer')
    const next = content.getByText('Second sheet note')
    expect(prompt.compareDocumentPosition(answer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(answer.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('aligns itemized receipt rows and keeps unreadable-to-the-table source lines', () => {
    const p = pg('p1', 0, [ln('', 'printed', 'Item | Qty | Price'), ln('', 'printed', 'Oats | 1 | 4.25'), ln('', 'printed', 'Keep your receipt')], 'receipt')
    render(<MemoryRouter><DocumentScreen doc={hwDoc} pages={[p]} photos={{}} device="unavailable" /></MemoryRouter>)
    const content = within(screen.getByRole('tabpanel', { name: 'Overview' }))
    expect(content.getByRole('columnheader', { name: 'Price' })).toBeTruthy()
    expect(content.getByRole('cell', { name: '4.25' })).toBeTruthy()
    expect(content.getByText('Keep your receipt')).toBeTruthy()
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

// Scanned frame (gift card, pass or ticket). jsdom never loads images, so Image and the canvas crop are stubbed.
vi.mock('@/lib/crop', async (orig) => ({ ...(await orig<typeof import('@/lib/crop')>()), cropToDataUrl: vi.fn(async () => 'data:image/jpeg;base64,CROP') }))

const loadable = (w: number, h: number) => {
  class Img {
    naturalWidth = w
    naturalHeight = h
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    set src(_: string) { setTimeout(() => this.onload?.(), 0) }
  }
  vi.stubGlobal('Image', Img)
}
afterEach(() => vi.unstubAllGlobals())

const scanDoc = (fields?: Record<string, string>): Doc => ({ ...doc, title: 'Gift card', subject: 'Gift card', fields })
const scanPages = (box: Page['box']) => [{ ...pg('p1', 0, [ln('', 'printed', 'Greenway Market')], 'gift_card'), box }]
const photos = { p1: 'data:image/jpeg;base64,FULL' }

describe('TypeView scanned frame', () => {
  it('shows the full photo and the fields when there is no box', () => {
    render(<TypeView type="gift_card" doc={scanDoc({ Store: 'Greenway', Balance: '$25.00', Expiry: 'Mar 2028' })} pages={scanPages(null)} photos={photos} />)
    expect((screen.getByAltText('Photo of the gift card') as HTMLImageElement).src).toContain('FULL')
    expect(screen.getByLabelText('Store')).toHaveProperty('value', 'Greenway')
    expect(screen.getByLabelText('Balance')).toHaveProperty('value', '$25.00')
    expect(screen.getByLabelText('Expiry')).toHaveProperty('value', 'Mar 2028')
  })
  it('crops a gift card to 1.586 and puts the image 7/12 and the fields 5/12', async () => {
    loadable(1500, 2000)
    render(<TypeView type="gift_card" doc={scanDoc()} pages={scanPages([300, 80, 560, 920])} photos={photos} />)
    const img = (await screen.findByAltText('Photo of the gift card')) as HTMLImageElement
    await waitFor(() => expect(img.src).toContain('CROP'))
    const fig = img.closest('figure') as HTMLElement
    expect(parseFloat(fig.style.aspectRatio)).toBe(1.586)
    expect(fig.className).toMatch(/rounded-\[6px\]/)
    expect(fig.parentElement!.className).toContain('md:col-span-7')
    expect(screen.getByLabelText('Store').closest('[class*="md:col-span-5"]')).toBeTruthy()
  })
  it('crops a pass to its clamped long shape with its own fields', async () => {
    loadable(1500, 2000)
    render(<TypeView type="ticket_or_pass" doc={scanDoc()} pages={scanPages([250, 60, 420, 940])} photos={photos} />)
    const img = (await screen.findByAltText('Photo of the pass or ticket')) as HTMLImageElement
    await waitFor(() => expect(img.src).toContain('CROP'))
    expect(parseFloat((img.closest('figure') as HTMLElement).style.aspectRatio)).toBe(3.2)
    for (const k of ['Event', 'Date', 'Time', 'Seat']) expect(screen.getByLabelText(k)).toBeTruthy()
  })
  it('falls back to the full photo for a box that is too small', async () => {
    loadable(1500, 2000)
    render(<TypeView type="gift_card" doc={scanDoc()} pages={scanPages([100, 100, 150, 150])} photos={photos} />)
    await new Promise((r) => setTimeout(r, 20))
    expect((screen.getByAltText('Photo of the gift card') as HTMLImageElement).src).toContain('FULL')
  })
  it('renders no frame for other types', () => {
    for (const t of ['other', 'homework'] as const) {
      const { container, unmount } = render(<TypeView type={t} doc={scanDoc()} pages={scanPages(null)} photos={photos} />)
      expect(container.querySelector('img')).toBeNull()
      unmount()
    }
  })
  it('saves edited fields through onFields', () => {
    const onFields = vi.fn()
    render(<TypeView type="gift_card" doc={scanDoc({ Store: 'Greenway' })} pages={scanPages(null)} photos={photos} onFields={onFields} />)
    fireEvent.change(screen.getByLabelText('Balance'), { target: { value: '$30' } })
    fireEvent.blur(screen.getByLabelText('Balance'))
    expect(onFields).toHaveBeenCalledWith({ Store: 'Greenway', Balance: '$30' })
  })
})

describe('PrintView scanned', () => {
  it('prints the image and a field list above the lines', () => {
    const { container } = render(<PrintView type="gift_card" doc={scanDoc({ Store: 'Greenway', Balance: '$25.00' })} pages={scanPages(null)} photos={photos} />)
    expect(container.querySelector('img')).toBeTruthy()
    expect(container.querySelector('dl')!.textContent).toContain('$25.00')
    expect(container.textContent).toContain('Greenway Market')
  })
})

describe('gift card privacy', () => {
  const secret = [ln('', 'printed', 'Card 6006 4912 3456 7890'), ln('', 'printed', 'PIN 4821')]
  const gcPages = [{ ...pg('p1', 0, secret, 'gift_card'), box: null }]
  const gcDoc = scanDoc({ Store: 'Greenway' })
  const img = () => screen.getByAltText('Photo of the gift card') as HTMLImageElement
  it('blurs the photo until Show, and Hide blurs it again', () => {
    render(<TypeView type="gift_card" doc={gcDoc} pages={gcPages} photos={photos} />)
    expect(img().className).toContain('blur-md')
    expect(img().className).toContain('select-none')
    fireEvent.click(screen.getByRole('button', { name: 'Show gift card details' }))
    expect(img().className).not.toContain('blur-md')
    fireEvent.click(screen.getByRole('button', { name: 'Hide gift card details' }))
    expect(img().className).toContain('blur-md')
  })
  it('labels the button Show and Hide', () => {
    render(<TypeView type="gift_card" doc={gcDoc} pages={gcPages} photos={photos} />)
    const b = screen.getByRole('button', { name: 'Show gift card details' })
    expect(b.textContent).toBe('Show')
    fireEvent.click(b)
    expect(screen.getByRole('button', { name: 'Hide gift card details' }).textContent).toBe('Hide')
  })
  it('follows the revealed prop when the document owns the state', () => {
    const onReveal = vi.fn()
    const { rerender } = render(<TypeView type="gift_card" doc={gcDoc} pages={gcPages} photos={photos} revealed={false} onReveal={onReveal} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show gift card details' }))
    expect(onReveal).toHaveBeenCalledWith(true)
    expect(img().className).toContain('blur-md')
    rerender(<TypeView type="gift_card" doc={gcDoc} pages={gcPages} photos={photos} revealed onReveal={onReveal} />)
    expect(img().className).not.toContain('blur-md')
  })
  it('masks a card number typed into a field and does not save the bullets', () => {
    const onFields = vi.fn()
    render(<TypeView type="gift_card" doc={scanDoc({ Store: '6006 4912 3456 7890' })} pages={gcPages} photos={photos} onFields={onFields} />)
    const store = screen.getByLabelText('Store') as HTMLInputElement
    expect(store.value).toBe('•••• •••• •••• 7890')
    expect(store.readOnly).toBe(true)
    fireEvent.blur(store)
    expect(onFields).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Show gift card details' }))
    expect((screen.getByLabelText('Store') as HTMLInputElement).value).toBe('6006 4912 3456 7890')
  })
  it('has no Show button and no blur for other types', () => {
    render(<TypeView type="ticket_or_pass" doc={scanDoc()} pages={gcPages} photos={photos} />)
    expect(screen.queryByRole('button', { name: /gift card details/ })).toBeNull()
    expect(screen.getByAltText('Photo of the pass or ticket').className).not.toContain('blur')
  })
})

describe('DocumentScreen gift card privacy', () => {
  const gcPages = [{ ...pg('p1', 0, [ln('', 'printed', 'Card 6006 4912 3456 7890')], 'gift_card'), box: null }]
  const open = () => render(<MemoryRouter><DocumentScreen doc={scanDoc()} pages={gcPages} photos={photos} device="unavailable" /></MemoryRouter>)
  it('masks the page lines and the photos until Show, then shows them, then Hide masks again', async () => {
    const m = within(open().container.querySelector('main')!)
    expect(within(m.getByRole('tabpanel', { name: 'Overview' })).getByText('Card •••• •••• •••• 7890')).toBeTruthy()
    fireEvent.click(m.getByRole('tab', { name: 'Pages' }))
    fireEvent.click(m.getByRole('button', { name: 'Show scan' }))
    expect((await screen.findByAltText('Photo of page 1')).className).toContain('blur-md')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fireEvent.click(m.getByRole('button', { name: 'Show gift card details' }))
    expect(within(m.getByRole('tabpanel', { name: 'Pages' })).getByText('Card 6006 4912 3456 7890')).toBeTruthy()
    fireEvent.click(m.getByRole('button', { name: 'Show scan' }))
    expect((await screen.findByAltText('Photo of page 1')).className).not.toContain('blur-md')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fireEvent.click(m.getByRole('button', { name: 'Hide gift card details' }))
    expect(within(m.getByRole('tabpanel', { name: 'Pages' })).getByText('Card •••• •••• •••• 7890')).toBeTruthy()
  })
  it('prints masked and blurred even after Show', () => {
    const { container } = open()
    fireEvent.click(within(container.querySelector('main')!).getByRole('button', { name: 'Show gift card details' }))
    const article = container.querySelector('article')!
    expect(article.textContent).toContain('•••• •••• •••• 7890')
    expect(article.textContent).not.toContain('6006')
    expect(article.querySelector('img')!.className).toContain('blur-md')
  })
  it('never logs anything', () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => {}))
    const m = within(open().container.querySelector('main')!)
    fireEvent.click(m.getByRole('button', { name: 'Show gift card details' }))
    fireEvent.click(m.getByRole('button', { name: 'Hide gift card details' }))
    for (const s of spies) expect(s).not.toHaveBeenCalled()
    spies.forEach((s) => s.mockRestore())
  })
})

const gcPages0 = () => [{ ...pg('p1', 0, [ln('', 'printed', 'x')], 'gift_card'), box: null }]
describe('DocumentScreen reveal reset', () => {
  const gcPages = [{ ...pg('p1', 0, [ln('', 'printed', 'Card 6006 4912 3456 7890')], 'gift_card'), box: null }]
  const view = (t: Doc['docTypeUser']) => <MemoryRouter><DocumentScreen doc={{ ...scanDoc(), docTypeUser: t }} pages={gcPages} photos={photos} device="unavailable" /></MemoryRouter>
  it('hides again after the type changes away and back', () => {
    const { container, rerender } = render(view('gift_card'))
    const m = () => within(container.querySelector('main')!)
    fireEvent.click(m().getByRole('button', { name: 'Show gift card details' }))
    expect(within(m().getByRole('tabpanel', { name: 'Overview' })).getByText('Card 6006 4912 3456 7890')).toBeTruthy()
    rerender(view('receipt'))
    rerender(view('gift_card'))
    expect(m().getByRole('button', { name: 'Show gift card details' })).toBeTruthy()
    expect(within(m().getByRole('tabpanel', { name: 'Overview' })).getByText('Card •••• •••• •••• 7890')).toBeTruthy()
  })
})

describe('FieldList resync', () => {
  it('shows the cleaned value after a save drops a card number', () => {
    const onFields = vi.fn()
    render(<TypeView type="gift_card" doc={scanDoc({ Store: 'Greenway' })} pages={gcPages0()} photos={photos} onFields={onFields} revealed onReveal={() => {}} />)
    const store = screen.getByLabelText('Store') as HTMLInputElement
    fireEvent.change(store, { target: { value: '6006 4912 3456 7890' } })
    fireEvent.blur(store)
    expect((screen.getByLabelText('Store') as HTMLInputElement).value).toBe('')
  })
})

describe('PrintView gift card privacy', () => {
  it('masks lines and blurs the image for a gift card, and does neither for a pass', () => {
    const lines = [ln('', 'printed', 'Card 6006 4912 3456 7890'), ln('', 'printed', 'PIN 4821')]
    const pgs = [{ ...pg('p1', 0, lines, 'gift_card'), box: null }]
    const { container, rerender } = render(<PrintView type="gift_card" doc={scanDoc({ Store: 'Greenway' })} pages={pgs} photos={photos} />)
    expect(container.textContent).toContain('Card •••• •••• •••• 7890')
    expect(container.textContent).toContain('PIN ••••')
    expect(container.textContent).not.toMatch(/6006|4821/)
    expect(container.querySelector('img')!.className).toContain('blur-md')
    rerender(<PrintView type="ticket_or_pass" doc={scanDoc()} pages={pgs} photos={photos} />)
    expect(container.textContent).toContain('6006 4912 3456 7890')
    expect(container.querySelector('img')!.className).not.toContain('blur')
  })
})

describe('TypeView receipt', () => {
  const rLines = [ln('', 'printed', 'Greenway Market'), ln('', 'printed', 'Milk | 3.49'), ln('', 'printed', 'Eggs | 4.20'), ln('', 'printed', 'Total | 7.69')]
  const rPages = (box: Page['box']) => [{ ...pg('p1', 0, rLines, 'receipt'), box }]
  const rDoc = scanDoc({ Store: 'Greenway Market', Date: 'Nov 22', Total: '$7.69' })
  it('crops to a tall narrow frame, image 4/12 and fields 8/12, with the item count', async () => {
    loadable(1500, 2000)
    render(<TypeView type="receipt" doc={rDoc} pages={rPages([50, 300, 950, 600])} photos={photos} />)
    const img = (await screen.findByAltText('Photo of the receipt')) as HTMLImageElement
    await waitFor(() => expect(img.src).toContain('CROP'))
    const fig = img.closest('figure') as HTMLElement
    expect(parseFloat(fig.style.aspectRatio)).toBeLessThanOrEqual(0.6)
    expect(fig.parentElement!.className).toContain('md:col-span-4')
    expect(screen.getByLabelText('Store').closest('[class*="md:col-span-8"]')).toBeTruthy()
    for (const k of ['Store', 'Date', 'Total']) expect(screen.getByLabelText(k)).toBeTruthy()
    expect(screen.getByText('2 items')).toBeTruthy()
  })
  it('shows the full photo when there is no box, and no Show button', () => {
    render(<TypeView type="receipt" doc={rDoc} pages={rPages(null)} photos={photos} />)
    const img = screen.getByAltText('Photo of the receipt') as HTMLImageElement
    expect(img.src).toContain('FULL')
    expect(img.className).not.toContain('blur')
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('prints the image and fields above the lines', () => {
    const { container } = render(<PrintView type="receipt" doc={rDoc} pages={rPages(null)} photos={photos} />)
    expect(container.querySelector('img')).toBeTruthy()
    expect(container.querySelector('dl')!.textContent).toContain('$7.69')
    expect(container.querySelector('dl')!.textContent).toContain('2 items')
  })
})

describe('DocumentScreen Details labels', () => {
  const lDoc: Doc = { ...doc, tags: ['volunteer'], labels: ['volunteer', 'magical forest', 'admission'] }
  const openDetails = (d: Doc, device: 'on' | 'ready' | 'unavailable' = 'unavailable') => {
    const r = render(<MemoryRouter><DocumentScreen doc={d} pages={pages} photos={{}} device={device} /></MemoryRouter>)
    fireEvent.click(within(r.container.querySelector('main')!).getByRole('button', { name: 'Details' }))
    return within(r.container.querySelector('main')!)
  }
  it('shows tags and labels only behind Show all labels, as one comma line', () => {
    const m = openDetails({ ...doc, tags: ['math', 'Forest'], labels: ['forest', 'magical forest', 'school'] })
    const toggle = m.getByRole('button', { name: 'Show all labels (4)' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(m.queryByRole('list', { name: 'Tags' })).toBeNull()
    expect(m.getByLabelText('All labels').hidden).toBe(true)
    fireEvent.click(toggle)
    expect(m.getByRole('group', { name: 'All labels' }).textContent).toBe('math, Forest, magical forest, school')
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(m.getByRole('button', { name: 'Hide labels' }))
    expect(m.getByLabelText('All labels').hidden).toBe(true)
  })
  it('offers no toggle when there are no tags and no labels', () => {
    const m = openDetails({ ...lDoc, tags: [], labels: [] })
    expect(m.queryByRole('button', { name: /labels/ })).toBeNull()
  })
  it('shows the status as one muted line with the timing in mono', () => {
    const r = render(<MemoryRouter><DocumentScreen doc={doc} pages={[{ ...pages[0], status: 'done', readMs: 2100 }]} photos={{}} device="unavailable" /></MemoryRouter>)
    const m = within(r.container.querySelector('main')!)
    fireEvent.click(m.getByRole('button', { name: 'Details' }))
    const line = m.getByText((_, el) => el?.tagName === 'P' && el.textContent === 'Filed on device · Page 1 read in cloud · 2.1 s')
    expect(line.className).toContain('text-muted-foreground')
    expect(within(line).getByText('2.1 s').className).toContain('font-mono')
    expect(line.parentElement!.querySelector('.bg-primary, .bg-secondary')).toBeNull()
  })
  it('keeps gift card labels masked', () => {
    const gc = [{ ...pg('p1', 0, [ln('', 'printed', 'x')], 'gift_card'), box: null }]
    const r = render(<MemoryRouter><DocumentScreen doc={{ ...scanDoc(), tags: ['card 6006 4912 3456 7890'], labels: [] }} pages={gc} photos={photos} device="unavailable" /></MemoryRouter>)
    const m = within(r.container.querySelector('main')!)
    fireEvent.click(m.getByRole('button', { name: 'Details' }))
    fireEvent.click(m.getByRole('button', { name: 'Show all labels (1)' }))
    expect(m.getByLabelText('All labels').textContent).toContain('•••• •••• •••• 7890')
    expect(m.getByLabelText('All labels').textContent).not.toContain('6006')
  })
  it('shows no on-device box once it is on, and the turn-on control while it is off', () => {
    expect(openDetails(lDoc, 'on').queryByText('On-device AI is on')).toBeNull()
    cleanup()
    expect(openDetails(lDoc, 'ready').getByRole('button', { name: 'Turn on on-device AI' })).toBeTruthy()
  })
  it('renders no photo in the Overview of a done ticket', () => {
    const tPages = [{ ...pg('p1', 0, [ln('', 'printed', 'Magical Forest')], 'ticket_or_pass'), box: null }]
    const { container } = render(<MemoryRouter><DocumentScreen doc={doc} pages={tPages} photos={photos} device="unavailable" /></MemoryRouter>)
    expect(within(container.querySelector('main')!).getByRole('tabpanel', { name: 'Overview' }).querySelector('img')).toBeNull()
  })
})

describe('DocumentScreen labels and title', () => {
  it('counts a label that matches a tag in another case only once', () => {
    screenFor({ ...doc, tags: ['Disney'], labels: ['disney', 'parade'] }, pages)
    expect(screen.getByRole('button', { name: 'Show all labels (2)', hidden: true })).toBeTruthy()
  })
  it('gives the title one accessible copy, the Title field', () => {
    const { container } = screenFor(doc, pages)
    const h1 = container.querySelector('textarea[aria-label="Title"]')!.closest('h1')!
    expect(within(h1).getByRole('textbox', { name: 'Title' })).toHaveProperty('value', 'Reminders')
    expect(within(h1).queryAllByText('Reminders').filter((e) => e.tagName !== 'TEXTAREA')).toHaveLength(0)
  })
})
