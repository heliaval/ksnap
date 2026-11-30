import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import LibraryScreen, { LIBRARY_STEPS } from './LibraryScreen'
import type { Doc } from '@/lib/types'
import { backfillThumb } from '@/data/thumb'
import { formSample, READ_LINES } from '@/lib/tutorialSample'

vi.mock('@/data/thumb', () => ({ backfillThumb: vi.fn(async () => 'data:image/jpeg;base64,MADE') }))

const mk = (id: string, title: string): Doc => ({ id, title, subject: 'Receipt', titleUserSet: false, titleSource: 'device', pageCount: 2, tags: ['food'], updatedAt: new Date('2026-11-22T15:00:00') })
const docs = [mk('a', 'Alpha'), mk('b', 'Beta')]
const ask = (q: string) => {
  fireEvent.change(screen.getByLabelText('Find a document'), { target: { value: q } })
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
}
const show = (props: Partial<React.ComponentProps<typeof LibraryScreen>> = {}) =>
  render(<MemoryRouter><LibraryScreen docs={docs} {...props} /></MemoryRouter>)

afterEach(() => { cleanup(); localStorage.clear() })

describe('LibraryScreen chat layout', () => {
  it('idle: heading and bar first, no example chips, no paper objects, then Your documents', () => {
    show()
    expect(screen.getByRole('heading', { level: 1, name: 'What are you looking for?' })).toBeTruthy()
    expect(screen.getByRole('search')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'my chemistry notes' })).toBeNull()
    expect(document.querySelector('[data-layer]')).toBeNull()
    expect(screen.getByText('Your documents')).toBeTruthy()
    expect(screen.queryByTestId('question')).toBeNull()
    expect(screen.queryByRole('button', { name: /New document/ })).toBeNull()
  })
  it('header has a Replay tutorial link that starts the walkthrough', () => {
    show()
    const link = screen.getByRole('link', { name: /Replay tutorial/ })
    expect(link.getAttribute('href')).toBe('/docs?tour=1')
    expect(link.textContent).toBe('TutorialReplay tutorial') // phone and laptop wording, one shown by CSS
  })
  it('a typed search runs, and the thread shows the question and the answer rows', async () => {
    const runSearch = vi.fn(async () => ({ hits: [{ id: 'b', why: 'Because beta' }], source: 'device' as const }))
    show({ runSearch })
    ask('my chemistry notes')
    expect(runSearch).toHaveBeenCalledWith('my chemistry notes')
    expect(screen.getByTestId('question').textContent).toBe('my chemistry notes')
    await waitFor(() => screen.getByText('Searched on device'))
    expect(screen.getByText('Beta')).toBeTruthy()
    expect(screen.getByText('Because beta')).toBeTruthy()
    expect(screen.queryByText('Alpha')).toBeNull()
    expect(screen.queryByText('Your documents')).toBeNull()
  })
  it('shows Matched by keywords', async () => {
    show({ runSearch: async () => ({ hits: [{ id: 'b' }], source: 'keywords' as const }) })
    ask('chem homework')
    await waitFor(() => screen.getByText('Matched by keywords'))
    expect(screen.getByText((_, el) => el?.tagName === 'SPAN' && el.textContent === '1 match')).toBeTruthy()
    expect(screen.queryByText('Searched in the cloud')).toBeNull()
  })
  it('shows the skeleton as the answer while searching', () => {
    show({ runSearch: () => new Promise(() => {}) })
    ask('receipts')
    expect(screen.getAllByLabelText('Searching').length).toBeGreaterThan(0)
    expect(screen.getByTestId('question').textContent).toBe('receipts')
  })
  it('shows only the latest question', async () => {
    const runSearch = vi.fn(async () => ({ hits: [], source: 'device' as const }))
    show({ runSearch })
    ask('first')
    await waitFor(() => screen.getByText(/Nothing matches that/))
    ask('second')
    expect(screen.getAllByTestId('question')).toHaveLength(1)
    expect(screen.getByTestId('question').textContent).toBe('second')
  })
  it('a search made while an earlier one is pending: only the latest results show', async () => {
    const pend: ((r: { hits: { id: string }[]; source: 'device' }) => void)[] = []
    show({ runSearch: () => new Promise((res) => { pend.push(res) }) })
    ask('typed')
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    ask('later')
    await act(async () => { pend[1]({ hits: [{ id: 'b' }], source: 'device' }); pend[0]({ hits: [{ id: 'a' }], source: 'device' }) })
    expect(screen.getByText('Beta')).toBeTruthy()
    expect(screen.queryByText('Alpha')).toBeNull()
    expect(screen.getByTestId('question').textContent).toBe('later')
  })
  it('Clear returns to idle with no question', async () => {
    show({ runSearch: async () => ({ hits: [{ id: 'b' }], source: 'device' as const }) })
    ask('receipts')
    await waitFor(() => screen.getByText('Searched on device'))
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.queryByTestId('question')).toBeNull()
    expect(screen.getByText('Alpha')).toBeTruthy()
  })
  it('docks the prompt bar to the bottom on phones and pads the content', () => {
    show()
    const wrap = screen.getByRole('search').parentElement!
    for (const c of ['fixed', 'inset-x-0', 'bottom-0', 'md:static', 'bg-background']) expect(wrap.classList.contains(c)).toBe(true)
    expect(wrap.className).toMatch(/pb-\[max\(env\(safe-area-inset-bottom\)/)
    expect(screen.getByRole('main').classList.contains('pb-56')).toBe(true)
    expect(screen.getByRole('main').classList.contains('md:pb-10')).toBe(true)
  })
  it('empty library: same screen minus the list, with a quiet line', () => {
    const onAddFiles = vi.fn()
    show({ docs: [], onAddFiles })
    expect(screen.getByRole('heading', { level: 1, name: 'What are you looking for?' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add a document' })).toBeTruthy()
    expect(screen.getByText('Add a page with the + button.')).toBeTruthy()
    expect(screen.queryByText('Your documents')).toBeNull()
    expect(screen.queryByText('Add your first document')).toBeNull()
    expect(screen.queryByText('Take the tour')).toBeNull()
    const f = new File(['x'], 'a.png', { type: 'image/png' })
    fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [f] } })
    expect(onAddFiles).toHaveBeenCalledWith([f])
  })
  const header = () => within(screen.getByText('Your documents').parentElement!)
  it('header Add a document opens a picker and adds the chosen files', () => {
    const onAddFiles = vi.fn()
    show({ onAddFiles })
    const btn = header().getByRole('button', { name: 'Add a document' })
    expect(btn.textContent).toBe('Add a document')
    expect(btn.className).toContain('md:inline-flex')
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function () {})
    fireEvent.click(btn)
    expect(click).toHaveBeenCalledTimes(1)
    const input = click.mock.contexts[0] as HTMLInputElement
    click.mockRestore()
    expect(input.type).toBe('file')
    const f = new File(['x'], 'a.png', { type: 'image/png' })
    fireEvent.change(input, { target: { files: [f] } })
    expect(onAddFiles).toHaveBeenCalledWith([f])
  })
  it('no header button without onAddFiles', () => {
    show()
    expect(header().queryByRole('button', { name: 'Add a document' })).toBeNull()
  })
})

describe('LibraryScreen walkthrough', () => {
  const run = (props: Partial<React.ComponentProps<typeof LibraryScreen>> = {}) => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduced-motion'), addEventListener() {}, removeEventListener() {} }))
    Element.prototype.scrollIntoView = vi.fn()
    const done = vi.fn()
    show({ walkthrough: true, onWalkthroughDone: done, status: { model: 'Gemini Nano', where: 'device', detail: 'x', online: true }, ...props })
    return done
  }
  const tab = () => fireEvent.keyDown(window, { key: 'Tab' })
  afterEach(() => vi.unstubAllGlobals())

  it('exports six steps', () => {
    expect(LIBRARY_STEPS).toHaveLength(6)
    expect(LIBRARY_STEPS.map((s) => s.target)).toEqual(['add', 'sample', 'sample', 'sample', 'status', 'bar'])
  })
  it('starts on the + button with its caption', () => {
    run({ docs: [] })
    expect(screen.getByRole('status').textContent).toContain('The + button adds')
    expect(document.querySelector('[data-walk="add"]')!.getAttribute('data-active')).toBe('true')
    expect(screen.queryByTestId('note-stage')).toBeNull()
  })
  it('header button is disabled during the walkthrough', () => {
    run({ onAddFiles: vi.fn() })
    const btn = within(screen.getByText('Your documents').parentElement!).getByRole('button', { name: 'Add a document', hidden: true }) as HTMLButtonElement
    expect(btn.disabled).toBe(true)
  })
  it('step 0 shows the dropping photo near +', () => {
    run({ docs: [] })
    expect(screen.getByTestId('note-drop').getAttribute('aria-hidden')).toBe('true')
    tab(); tab()
    expect(screen.queryByTestId('note-drop')).toBeNull()
  })
  it('keeps the whole prompt bar sharp and inert while emphasizing +', () => {
    run({ docs: [] })
    const bar = document.querySelector('[data-walk="bar"]')!
    const add = document.querySelector('[data-walk="add"]')!
    expect(bar.classList.contains('z-50')).toBe(true)
    expect(bar.querySelector('[class*="blur-["]')).toBeNull()
    expect(add.classList.contains('ring-primary')).toBe(true)
    expect(bar.closest('[inert]')).not.toBeNull()
    expect(screen.getByTestId('walkthrough-overlay')).toBeTruthy()

    tab()
    expect(bar.classList.contains('z-50')).toBe(false)
    expect(add.classList.contains('ring-primary')).toBe(false)
  })
  it('shows the sample note on steps 2 to 4 and Escape ends it once', async () => {
    const done = run() // with documents the stage fades out; an empty library hands it to the grid instead
    tab()
    expect(document.querySelector('[data-walk="add"]')!.getAttribute('data-active')).toBe('false')
    tab()
    expect(screen.getByTestId('note-stage')).toBeTruthy()
    tab()
    expect(screen.getByText(READ_LINES[0])).toBeTruthy()
    tab(); tab()
    expect(screen.getByText('Filed on device')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(done).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByTestId('note-stage')).toBeNull())
    expect(document.activeElement).toBe(screen.getByLabelText('Find a document'))
  })
  it('Skip ends it once', () => {
    const done = run({ docs: [] })
    fireEvent.click(screen.getByRole('button', { name: 'Close walkthrough' }))
    expect(done).toHaveBeenCalledTimes(1)
  })
  it('keeps documents visible under the overlay and after Skip', () => {
    run()
    expect(screen.getByText('Alpha')).toBeTruthy()
    expect(screen.getByTestId('walkthrough-overlay')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close walkthrough' }))
    expect(screen.getByText('Alpha')).toBeTruthy()
    expect(screen.getByText('Beta')).toBeTruthy()
  })
  const gridSamples = () => { const g = screen.queryByTestId('doc-grid'); return g ? within(g).queryAllByText('Sample').length : 0 }
  it('empty library before the tour: no Sample, shows the + line', () => {
    show({ docs: [] })
    expect(screen.queryByTestId('tutorial-sample')).toBeNull()
    expect(screen.queryByText('Sample')).toBeNull()
    expect(screen.getByText('Add a page with the + button.')).toBeTruthy()
  })
  it('closing the tour (Escape) forms the sample: one Sample card in the grid', () => {
    run({ docs: [] })
    expect(screen.queryByTestId('tutorial-sample')).toBeNull()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByTestId('doc-grid').querySelector('[data-testid="tutorial-sample"] [data-shape="sticky_note"]')).toBeTruthy()
    expect(gridSamples()).toBe(1)
    expect(screen.getByText('Add a page with the + button.')).toBeTruthy()
  })
  it('finishing the tour forms it too', () => {
    const done = run({ docs: [] })
    for (let i = 0; i < LIBRARY_STEPS.length * 2; i++) tab()
    expect(done).toHaveBeenCalledTimes(1)
    expect(gridSamples()).toBe(1)
  })
  it('Skip forms it, scoped to the uid', () => {
    run({ docs: [], uid: 'u9' })
    fireEvent.click(screen.getByRole('button', { name: 'Close walkthrough' }))
    expect(gridSamples()).toBe(1)
    expect(localStorage.getItem('ksnap.sample.u9')).toBeTruthy()
  })
  it('with real documents the sample never shows in the grid, even after the tour', async () => {
    run()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByTestId('tutorial-sample')).toBeNull()
    expect(gridSamples()).toBe(0)
  })
  it('docs going from 1 to 0 brings the sample back, and the first doc hides it', () => {
    formSample('local')
    const one = [mk('a', 'Alpha')]
    const r = render(<MemoryRouter><LibraryScreen docs={one} /></MemoryRouter>)
    expect(screen.queryByTestId('tutorial-sample')).toBeNull()
    r.rerender(<MemoryRouter><LibraryScreen docs={[]} /></MemoryRouter>)
    expect(screen.getByTestId('tutorial-sample')).toBeTruthy()
    r.rerender(<MemoryRouter><LibraryScreen docs={one} /></MemoryRouter>)
    expect(screen.queryByTestId('tutorial-sample')).toBeNull()
  })
  it('a throwing localStorage still renders the library, with no sample', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('private') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('private') })
    try {
      show({ docs: [] })
      expect(screen.getByText('Add a page with the + button.')).toBeTruthy()
      expect(screen.queryByTestId('tutorial-sample')).toBeNull()
    } finally { vi.restoreAllMocks() }
  })
  it('during the tour the Cards view shows even when List is saved', () => {
    localStorage.setItem('ksnap.libraryView', 'list')
    run()
    expect(screen.getByTestId('doc-grid')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByTestId('doc-grid')).toBeNull()
    expect(localStorage.getItem('ksnap.libraryView')).toBe('list')
  })
})

describe('LibraryScreen row pictures', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.mocked(backfillThumb).mockClear() })
  const watch = () => {
    const cbs: IntersectionObserverCallback[] = []
    vi.stubGlobal('IntersectionObserver', class { constructor(cb: IntersectionObserverCallback) { cbs.push(cb) } observe() {} disconnect() {} unobserve() {} })
    return () => act(async () => { for (const cb of cbs) cb([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver) })
  }
  it('a row without a picture gets one made when it scrolls into view, bound to the uid', async () => {
    const intersect = watch()
    show({ uid: 'u1' })
    expect(backfillThumb).not.toHaveBeenCalled()
    await intersect()
    expect(backfillThumb).toHaveBeenCalledWith('u1', expect.objectContaining({ id: 'a' }))
    await waitFor(() => expect(document.querySelectorAll('img[src="data:image/jpeg;base64,MADE"]')).toHaveLength(2))
  })
  it('never loads a gift card row', async () => {
    const intersect = watch()
    show({ uid: 'u1', docs: [{ ...mk('g', 'Gift'), docTypeUser: 'gift_card' }] })
    await intersect()
    expect(backfillThumb).not.toHaveBeenCalled()
    expect(screen.getByTestId('thumb-masked')).toBeTruthy()
  })
  it('loads nothing without a uid (wireframes)', async () => {
    const intersect = watch()
    show()
    await intersect()
    expect(backfillThumb).not.toHaveBeenCalled()
  })
})

describe('LibraryScreen views', () => {
  afterEach(() => localStorage.clear())
  const cards = () => document.querySelectorAll('[data-testid="doc-grid"] [data-shape]').length
  it('Cards by default, never with rows; the toggle switches and back', () => {
    show()
    expect(cards()).toBeGreaterThanOrEqual(2)
    expect(screen.getByRole('button', { name: 'Cards' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'List' }))
    expect(cards()).toBe(0)
    expect(document.querySelector('[data-testid="doc-grid"]')).toBeNull()
    expect(screen.getByText('Alpha')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cards' }))
    expect(cards()).toBeGreaterThanOrEqual(2)
  })
  it('search results are rows only', async () => {
    show({ runSearch: async () => ({ hits: [{ id: 'b', why: 'Because beta' }], source: 'device' as const }) })
    ask('receipts')
    await waitFor(() => screen.getByText('Searched on device'))
    expect(cards()).toBe(0)
  })
  it('the grouping suggestion renders inside its card', () => {
    show({ suggestFor: 'a' })
    const g = screen.getByRole('group', { name: 'Suggested grouping' })
    expect(g.closest('[data-testid="doc-grid"] [data-shape]')).toBeTruthy()
    expect(g.closest('a')).toBeNull()
  })
})

describe('LibraryScreen Show scan', () => {
  it('opens the viewer with the first page image and loads on demand', async () => {
    const page = { id: 'p1', index: 0, status: 'done', error: null, lines: [], model: null, readMs: null, groupSuggestion: null }
    const loadPages = vi.fn(async () => [page] as never)
    const loadPhoto = vi.fn(async () => 'data:image/jpeg;base64,SCAN')
    show({ loadPages, loadPhoto })
    expect(loadPages).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Show scan of Alpha' }))
    const dialog = await screen.findByRole('dialog')
    expect(loadPages).toHaveBeenCalledWith(docs[0])
    await waitFor(() => expect(within(dialog).getByRole('img').getAttribute('src')).toBe('data:image/jpeg;base64,SCAN'))
    expect(loadPhoto).toHaveBeenCalledWith(docs[0], 'p1')
  })
  it('without loaders it still opens, with the no-photo state', async () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Show scan of Beta' }))
    await screen.findByText('Photo not shown here')
  })
  it('a failed page load says so and shows no viewer', async () => {
    show({ loadPages: () => Promise.reject(new Error('x')) })
    fireEvent.click(screen.getByRole('button', { name: 'Show scan of Alpha' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})

describe('LibraryScreen More menu calendar', () => {
  const ticket: Doc = { ...mk('t', 'Harbor pass'), docType: 'ticket_or_pass', fields: { Date: 'Dec 6, 2099', Time: '9:30 AM' } }
  const open = (d: Doc) => {
    show({ docs: [d], onDelete: vi.fn(async () => {}) })
    fireEvent.mouseDown(screen.getByRole('button', { name: `More for ${d.title}` }))
    fireEvent.click(screen.getByRole('button', { name: `More for ${d.title}` }))
  }
  it('lists the calendar choices before Delete, and Google opens a new tab', async () => {
    const win = vi.spyOn(window, 'open').mockReturnValue(null)
    open(ticket)
    const items = await screen.findAllByRole('menuitem')
    expect(items.map((i) => i.textContent)).toEqual(['Google Calendar', 'Apple / Outlook (.ics)', 'Delete'])
    fireEvent.click(items[0])
    expect(win).toHaveBeenCalledWith(expect.stringContaining('calendar.google.com'), '_blank', 'noopener,noreferrer')
    win.mockRestore()
  })
  it('a document without a date holds only Delete', async () => {
    open(mk('u', 'Undated'))
    const items = await screen.findAllByRole('menuitem')
    expect(items.map((i) => i.textContent)).toEqual(['Delete'])
  })
})
