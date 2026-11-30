import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { toast } from 'sonner'
import LibraryScreen from '@/screens/LibraryScreen'
import type { Doc, Page } from '@/lib/types'

const state = vi.hoisted(() => ({ docs: [] as Doc[], pages: {} as Record<string, Partial<Page>[]>, unsub: (() => {}) as () => void }))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))
vi.mock('@/data/docs', () => ({
  listenDocs: vi.fn((_uid: string, cb: (d: Doc[]) => void) => { cb(state.docs); return state.unsub }),
  listenPages: vi.fn((_uid: string, id: string, cb: (p: Page[]) => void) => { cb((state.pages[id] ?? []) as Page[]); return () => {} }),
  createDoc: vi.fn(async () => 'abc'),
  deleteDocument: vi.fn(async () => {}),
  addPage: vi.fn(async () => {}),
  acceptGroup: vi.fn(async () => {}),
  dismissGroup: vi.fn(async () => {}),
  runPending: vi.fn(async () => {}),
}))
vi.mock('@/ai/library', () => ({
  findDocs: vi.fn(async () => ({ ids: ['b'], source: 'device' })),
}))
vi.mock('@/ai/device', () => ({ deviceStatus: vi.fn(async () => 'available'), warmUp: vi.fn(async () => {}) }))

import Library, { docSummary } from './Library'
import { acceptGroup, addPage, createDoc, deleteDocument, listenDocs, runPending } from '@/data/docs'
import { findDocs } from '@/ai/library'
import { deviceStatus, warmUp } from '@/ai/device'

const mk = (id: string, title: string, pageCount = 2): Doc => ({ id, title, subject: 'Receipt', titleUserSet: false, titleSource: 'device', pageCount, tags: ['food'], updatedAt: new Date('2026-11-22T15:00:00') })
const show = () => render(<MemoryRouter><Routes><Route path="/" element={<Library uid="u1" />} /><Route path="/docs/:id" element={<p>doc page</p>} /></Routes></MemoryRouter>)

beforeEach(() => { state.docs = []; state.pages = {}; state.unsub = vi.fn(); vi.clearAllMocks() })
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('docSummary', () => {
  it('masks a card number and PIN already stored in searchText', () => {
    const s = docSummary({ ...mk('a', 'Card'), searchText: 'Card 6006 4912 3456 7890 PIN 4821' })
    expect(s).not.toContain('6006')
    expect(s).not.toContain('4821')
  })
  it('carries the receipt total from the saved search text', () => {
    const s = docSummary({ ...mk('a', 'Greenway Market receipt'), searchText: 'Greenway Market Total $47.30 Thank you' })
    expect(s).toContain('Greenway Market receipt | Receipt | food | 2026-11-22 | Greenway Market Total $47.30')
  })
  it('caps the text snippet at 120 characters', () => {
    expect(docSummary({ ...mk('a', 'T'), searchText: 'x'.repeat(500) }).split(' | ')[4].length).toBe(120)
  })
  it('docSummary stays under 300 characters', () => {
    const labels = Array.from({ length: 60 }, (_, i) => `label number ${i}`)
    const s = docSummary({ ...mk('a', 'Intermolecular forces practice'), subject: 'Chemistry worksheet', labels, searchText: 'word '.repeat(400) })
    expect(s.length).toBeLessThan(300)
  })
  it('adds up to 20 labels after the tags, without repeating a tag', () => {
    const s = docSummary({ ...mk('a', 'T'), labels: ['food', 'admission', ...Array.from({ length: 30 }, (_, i) => 'l' + i)] })
    expect(s.split(' | ')[2]).toBe(['food', 'admission', ...Array.from({ length: 18 }, (_, i) => 'l' + i)].join(', '))
  })
  it('carries title, type, tags and the ISO date', () => {
    const s = docSummary(mk('a', 'Greenway Market receipt'))
    expect(s).toContain('Greenway Market receipt')
    expect(s).toContain('Receipt')
    expect(s).toContain('food')
    expect(s).toContain('2026-11-22')
  })
})

describe('Library', () => {
  it('shows the empty library with its prompt bar and the add button', () => {
    show()
    expect(screen.getByText('Add a page with the + button.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add a document' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /New document/ })).toBeNull()
  })
  it('names the header logo link for screen readers', () => {
    show()
    expect(screen.getByRole('link', { name: 'kSnap, home' }).getAttribute('href')).toBe('/')
  })
  it('adds the first document from the empty state and opens it', async () => {
    show()
    const f = new File(['x'], 'a.png', { type: 'image/png' })
    fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [f] } })
    await screen.findByText('doc page')
    expect(createDoc).toHaveBeenCalledWith('u1')
    expect(addPage).toHaveBeenCalledWith('u1', 'abc', f)
  })
  it('renders one row per document with its page count', () => {
    state.docs = [mk('a', 'Alpha'), mk('b', 'Beta', 1)]
    show()
    expect(screen.getByText('Alpha')).toBeTruthy()
    expect(screen.getByText('Beta')).toBeTruthy()
    expect(screen.getByText('2 pages')).toBeTruthy()
    expect(screen.getByText('1 page')).toBeTruthy()
  })
  it('warms up the device model once', async () => {
    show()
    await waitFor(() => expect(warmUp).toHaveBeenCalledTimes(1))
  })
  it('searches and shows only the matches with the source label', async () => {
    state.docs = [mk('a', 'Alpha'), mk('b', 'Beta')]
    show()
    fireEvent.change(screen.getByLabelText('Find a document'), { target: { value: 'beta receipts' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => screen.getByText('Searched on device'))
    expect(findDocs).toHaveBeenCalledWith('beta receipts', expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), state.docs, { a: '', b: '' }, docSummary)
    expect(screen.queryByText('Alpha')).toBeNull()
    expect(screen.getByText('Beta')).toBeTruthy()
  })
  it('says nothing matches when the search finds nothing', async () => {
    vi.mocked(findDocs).mockResolvedValueOnce({ ids: [], source: 'cloud' })
    state.docs = [mk('a', 'Alpha')]
    show()
    fireEvent.change(screen.getByLabelText('Find a document'), { target: { value: 'tax forms' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => screen.getByText(/Nothing matches that/))
  })
  it('accepts a grouping suggestion on a single-page row', async () => {
    state.docs = [mk('a', 'Alpha', 1)]
    state.pages.a = [{ groupSuggestion: { docId: 'z', title: 'Chem notes', pageNumber: 2, source: 'device' } }]
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Add to that document' }))
    expect(acceptGroup).toHaveBeenCalledWith('u1', 'a')
  })
  it('shows the newest search when an older one resolves last', async () => {
    state.docs = [mk('a', 'Alpha'), mk('b', 'Beta')]
    const pend: ((r: { ids: string[]; source: 'device' }) => void)[] = []
    vi.mocked(findDocs).mockImplementation(() => new Promise((res) => { pend.push(res) }))
    show()
    const go = (q: string, label: string) => {
      fireEvent.change(screen.getByLabelText('Find a document'), { target: { value: q } })
      fireEvent.click(screen.getByRole('button', { name: label }))
    }
    go('alpha', 'Search')
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    go('beta', 'Search')
    await act(async () => { pend[1]({ ids: ['b'], source: 'device' }); pend[0]({ ids: ['a'], source: 'device' }) })
    expect(screen.getByText('Beta')).toBeTruthy()
    expect(screen.queryByText('Alpha')).toBeNull()
  })
  it('sets no state when unmounted during a search', async () => {
    state.docs = [mk('a', 'Alpha')]
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    let resolve!: (r: { ids: string[]; source: 'device' }) => void
    vi.mocked(findDocs).mockImplementation(() => new Promise((res) => { resolve = res }))
    const { unmount } = show()
    fireEvent.change(screen.getByLabelText('Find a document'), { target: { value: 'alpha' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    unmount()
    await act(async () => resolve({ ids: ['a'], source: 'device' }))
    expect(err).not.toHaveBeenCalled()
    err.mockRestore()
  })
  it('unsubscribes from the library on unmount and when the uid changes', () => {
    const { rerender, unmount } = render(<MemoryRouter><Library uid="u1" /></MemoryRouter>)
    const first = state.unsub
    state.unsub = vi.fn()
    rerender(<MemoryRouter><Library uid="u2" /></MemoryRouter>)
    expect(first).toHaveBeenCalledTimes(1)
    expect(listenDocs).toHaveBeenLastCalledWith('u2', expect.any(Function))
    unmount()
    expect(state.unsub).toHaveBeenCalledTimes(1)
  })
  describe('grouping card', () => {
    const withSuggestion = () => {
      state.docs = [mk('a', 'Alpha', 1)]
      state.pages.a = [{ groupSuggestion: { docId: 'z', title: 'Chem notes', pageNumber: 2, source: 'device' } }]
    }
    it('stays with disabled buttons until the change is saved', async () => {
      withSuggestion()
      let done!: () => void
      vi.mocked(acceptGroup).mockImplementationOnce(() => new Promise<void>((res) => { done = res }))
      show()
      fireEvent.click(screen.getByRole('button', { name: 'Add to that document' }))
      expect((screen.getByRole('button', { name: 'Add to that document' }) as HTMLButtonElement).disabled).toBe(true)
      expect((screen.getByRole('button', { name: 'Keep separate' }) as HTMLButtonElement).disabled).toBe(true)
      await act(async () => done())
      await waitFor(() => expect(screen.queryByRole('group', { name: 'Suggested grouping' })).toBeNull())
    })
    it('stays and shows a toast when saving fails', async () => {
      withSuggestion()
      vi.mocked(acceptGroup).mockRejectedValueOnce(new Error('nope'))
      show()
      fireEvent.click(screen.getByRole('button', { name: 'Add to that document' }))
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith('nope'))
      await waitFor(() => expect((screen.getByRole('button', { name: 'Add to that document' }) as HTMLButtonElement).disabled).toBe(false))
      expect(screen.getByRole('group', { name: 'Suggested grouping' })).toBeTruthy()
    })
  })
})

describe('LibraryScreen fixture search', () => {
  it('clears its timer when unmounted mid-search', () => {
    vi.useFakeTimers()
    const { unmount } = render(<MemoryRouter><LibraryScreen docs={[mk('a', 'Alpha')]} /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Find a document'), { target: { value: 'receipts' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
    vi.useRealTimers()
  })
})

describe('Library background filing', () => {
  const unfiled = (id: string): Doc => ({ ...mk(id, ''), titleSource: null })
  it('files each unfiled document once when Nano is on, and leaves filed ones alone', async () => {
    state.docs = [unfiled('a'), unfiled('b'), mk('c', 'Done')]
    show()
    await waitFor(() => expect(runPending).toHaveBeenCalledTimes(2))
    expect(runPending).toHaveBeenCalledWith('u1', 'a')
    expect(runPending).toHaveBeenCalledWith('u1', 'b')
  })
  it('runs nothing when on-device AI is unavailable', async () => {
    vi.mocked(deviceStatus).mockResolvedValueOnce('unavailable')
    state.docs = [unfiled('a')]
    show()
    await act(async () => {})
    expect(runPending).not.toHaveBeenCalled()
  })
  it('never runs more than 2 at a time', async () => {
    const release: (() => void)[] = []
    vi.mocked(runPending).mockImplementation(() => new Promise<void>((r) => { release.push(r) }))
    state.docs = [unfiled('a'), unfiled('b'), unfiled('c')]
    show()
    await waitFor(() => expect(runPending).toHaveBeenCalledTimes(2))
    release[0]()
    await waitFor(() => expect(runPending).toHaveBeenCalledTimes(3))
  })
})

describe('Library add from the prompt bar', () => {
  const pick = (...files: File[]) => fireEvent.change(document.querySelector('input[type=file]')!, { target: { files } })
  it('creates a document, adds the page and opens it', async () => {
    state.docs = [mk('a', 'Alpha')]
    show()
    const f = new File(['x'], 'a.png', { type: 'image/png' })
    pick(f)
    await screen.findByText('doc page')
    expect(createDoc).toHaveBeenCalledWith('u1')
    expect(addPage).toHaveBeenCalledWith('u1', 'abc', f)
  })
  it('rejects an unsupported file with a toast and creates nothing', async () => {
    state.docs = [mk('a', 'Alpha')]
    show()
    pick(new File(['x'], 'a.heic', { type: 'image/heic' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('File not added', expect.objectContaining({ description: expect.stringContaining('HEIC') })))
    expect(createDoc).not.toHaveBeenCalled()
  })
  it('ignores a second pick while one is running', async () => {
    show()
    const f = new File(['x'], 'a.png', { type: 'image/png' })
    pick(f)
    pick(f)
    await screen.findByText('doc page')
    expect(createDoc).toHaveBeenCalledTimes(1)
  })
  it('does not navigate when every page fails to add', async () => {
    vi.mocked(addPage).mockRejectedValueOnce(new Error('boom'))
    show()
    pick(new File(['x'], 'a.png', { type: 'image/png' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('File not added', expect.anything()))
    expect(screen.queryByText('doc page')).toBeNull()
  })
})

describe('Library deletion', () => {
  it.each(['Cards', 'List'])('deletes from %s only after confirmation succeeds', async (view) => {
    state.docs = [mk('a', 'Alpha')]
    let finish!: () => void
    vi.mocked(deleteDocument).mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve }))
    show()
    fireEvent.click(screen.getByRole('button', { name: view }))
    fireEvent.click(screen.getByRole('button', { name: 'More for Alpha' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))
    expect(await screen.findByRole('alertdialog')).toBeTruthy()
    expect(screen.getByText("This removes its pages and photos and can't be undone.")).toBeTruthy()
    expect(deleteDocument).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(deleteDocument).toHaveBeenCalledWith('u1', 'a')
    act(() => vi.mocked(listenDocs).mock.lastCall?.[1]([]))
    expect(screen.getByText('Alpha')).toBeTruthy()
    await act(async () => finish())
    expect(screen.queryByText('Alpha')).toBeNull()
    expect(screen.queryByRole('button', { name: /^More for/ })).toBeNull()
  })

  it('lets a ticket menu cancel without deleting or opening the document', async () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    state.docs = [{ ...mk('a', 'Alpha'), docTypeUser: 'ticket_or_pass' }]
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Cards' }))
    const more = screen.getByRole('button', { name: 'More for Alpha' })
    fireEvent.click(more)
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(deleteDocument).not.toHaveBeenCalled()
    expect(screen.queryByText('doc page')).toBeNull()
    expect(await screen.findByRole('link', { name: 'Open Alpha' })).toBeTruthy()
  })

  it('preserves the card when deletion fails', async () => {
    state.docs = [mk('a', 'Alpha')]
    vi.mocked(deleteDocument).mockRejectedValueOnce(new Error('offline'))
    show()
    fireEvent.click(screen.getByRole('button', { name: 'More for Alpha' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Could not delete the document. Try again.'))
    expect(screen.getByText('Alpha')).toBeTruthy()
  })
})
