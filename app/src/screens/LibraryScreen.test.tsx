import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import LibraryScreen, { LIBRARY_STEPS } from './LibraryScreen'
import type { Doc } from '@/lib/types'
import { backfillThumb } from '@/data/thumb'

vi.mock('@/data/thumb', () => ({ backfillThumb: vi.fn(async () => 'data:image/jpeg;base64,MADE') }))

const mk = (id: string, title: string): Doc => ({ id, title, subject: 'Receipt', titleUserSet: false, titleSource: 'device', pageCount: 2, tags: ['food'], updatedAt: new Date('2026-11-22T15:00:00') })
const docs = [mk('a', 'Alpha'), mk('b', 'Beta')]
const CHIPS = ['receipts from last week over $30', 'my chemistry notes', 'anything about derivatives']
const show = (props: Partial<React.ComponentProps<typeof LibraryScreen>> = {}) =>
  render(<MemoryRouter><LibraryScreen docs={docs} {...props} /></MemoryRouter>)

afterEach(cleanup)

describe('LibraryScreen chat layout', () => {
  it('idle: heading, three example chips and Your documents', () => {
    show()
    expect(screen.getByRole('heading', { level: 1, name: 'What are you looking for?' })).toBeTruthy()
    for (const c of CHIPS) expect(screen.getByRole('button', { name: c })).toBeTruthy()
    expect(screen.getByText('Your documents')).toBeTruthy()
    expect(screen.queryByTestId('question')).toBeNull()
    expect(screen.queryByRole('button', { name: /New document/ })).toBeNull()
  })
  it('a chip fills the bar, runs the search, and the thread shows the question and the answer rows', async () => {
    const runSearch = vi.fn(async () => ({ hits: [{ id: 'b', why: 'Because beta' }], source: 'device' as const }))
    show({ runSearch })
    fireEvent.click(screen.getByRole('button', { name: 'my chemistry notes' }))
    expect(runSearch).toHaveBeenCalledWith('my chemistry notes')
    expect((screen.getByLabelText('Find a document') as HTMLTextAreaElement).value).toBe('my chemistry notes')
    expect(screen.getByTestId('question').textContent).toBe('my chemistry notes')
    for (const c of CHIPS) expect(screen.queryByRole('button', { name: c })).toBeNull()
    await waitFor(() => screen.getByText('Searched on device'))
    expect(screen.getByText('Beta')).toBeTruthy()
    expect(screen.getByText('Because beta')).toBeTruthy()
    expect(screen.queryByText('Alpha')).toBeNull()
    expect(screen.queryByText('Your documents')).toBeNull()
  })
  it('shows the skeleton as the answer while searching', () => {
    show({ runSearch: () => new Promise(() => {}) })
    fireEvent.click(screen.getByRole('button', { name: CHIPS[0] }))
    expect(screen.getAllByLabelText('Searching').length).toBeGreaterThan(0)
    expect(screen.getByTestId('question').textContent).toBe(CHIPS[0])
  })
  it('shows only the latest question', async () => {
    const runSearch = vi.fn(async () => ({ hits: [], source: 'device' as const }))
    show({ runSearch })
    fireEvent.click(screen.getByRole('button', { name: CHIPS[1] }))
    await waitFor(() => screen.getByText(/Nothing matches that/))
    fireEvent.change(screen.getByLabelText('Find a document'), { target: { value: 'second' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(screen.getAllByTestId('question')).toHaveLength(1)
    expect(screen.getByTestId('question').textContent).toBe('second')
  })
  it('chip clicked while an earlier search is pending: only the chip results show', async () => {
    const pend: ((r: { hits: { id: string }[]; source: 'device' }) => void)[] = []
    show({ runSearch: () => new Promise((res) => { pend.push(res) }) })
    fireEvent.change(screen.getByLabelText('Find a document'), { target: { value: 'typed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    fireEvent.click(screen.getByRole('button', { name: CHIPS[2] }))
    await act(async () => { pend[1]({ hits: [{ id: 'b' }], source: 'device' }); pend[0]({ hits: [{ id: 'a' }], source: 'device' }) })
    expect(screen.getByText('Beta')).toBeTruthy()
    expect(screen.queryByText('Alpha')).toBeNull()
    expect(screen.getByTestId('question').textContent).toBe(CHIPS[2])
  })
  it('Clear returns to idle with the chips and no question', async () => {
    show({ runSearch: async () => ({ hits: [{ id: 'b' }], source: 'device' as const }) })
    fireEvent.click(screen.getByRole('button', { name: CHIPS[0] }))
    await waitFor(() => screen.getByText('Searched on device'))
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.queryByTestId('question')).toBeNull()
    expect(screen.getByRole('button', { name: CHIPS[0] })).toBeTruthy()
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
    for (const c of CHIPS) expect(screen.getByRole('button', { name: c })).toBeTruthy()
    expect(screen.getByText('Add a page with the + button.')).toBeTruthy()
    expect(screen.queryByText('Your documents')).toBeNull()
    expect(screen.queryByText('Add your first document')).toBeNull()
    expect(screen.queryByText('Take the tour')).toBeNull()
    const f = new File(['x'], 'a.png', { type: 'image/png' })
    fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [f] } })
    expect(onAddFiles).toHaveBeenCalledWith([f])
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
    expect(screen.queryByTestId('note-placeholder')).toBeNull()
  })
  it('shows the sample note on steps 2 to 4 and Escape ends it once', () => {
    const done = run({ docs: [] })
    tab()
    expect(document.querySelector('[data-walk="add"]')!.getAttribute('data-active')).toBe('false')
    tab()
    expect(screen.getByTestId('note-placeholder')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(done).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('note-placeholder')).toBeNull()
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
    fireEvent.click(screen.getByRole('button', { name: CHIPS[0] }))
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
