import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import type { Doc, Page } from '@/lib/types'

const state = vi.hoisted(() => ({ docs: [] as Doc[], pages: {} as Record<string, Partial<Page>[]> }))
vi.mock('@/data/docs', () => ({
  listenDocs: vi.fn((_uid: string, cb: (d: Doc[]) => void) => { cb(state.docs); return () => {} }),
  listenPages: vi.fn((_uid: string, id: string, cb: (p: Page[]) => void) => { cb((state.pages[id] ?? []) as Page[]); return () => {} }),
  createDoc: vi.fn(async () => 'abc'),
  acceptGroup: vi.fn(async () => {}),
  dismissGroup: vi.fn(async () => {}),
}))
vi.mock('@/ai/library', () => ({
  keywordCandidates: vi.fn((docs: Doc[]) => docs),
  searchDocs: vi.fn(async () => ({ ids: ['b'], source: 'device' })),
}))
vi.mock('@/ai/device', () => ({ deviceStatus: vi.fn(async () => 'available'), warmUp: vi.fn(async () => {}) }))

import Library, { docSummary } from './Library'
import { acceptGroup, createDoc } from '@/data/docs'
import { searchDocs } from '@/ai/library'
import { warmUp } from '@/ai/device'

const mk = (id: string, title: string, pageCount = 2): Doc => ({ id, title, subject: 'Receipt', titleUserSet: false, titleSource: 'device', pageCount, tags: ['food'], updatedAt: new Date('2026-11-22T15:00:00') })
const show = () => render(<MemoryRouter><Routes><Route path="/" element={<Library uid="u1" />} /><Route path="/docs/:id" element={<p>doc page</p>} /></Routes></MemoryRouter>)

beforeEach(() => { state.docs = []; state.pages = {}; vi.clearAllMocks() })
afterEach(cleanup)

describe('docSummary', () => {
  it('carries title, type, tags and the ISO date', () => {
    const s = docSummary(mk('a', 'Greenway Market receipt'))
    expect(s).toContain('Greenway Market receipt')
    expect(s).toContain('Receipt')
    expect(s).toContain('food')
    expect(s).toContain('2026-11-22')
  })
})

describe('Library', () => {
  it('shows the empty invitation and a New document button', () => {
    show()
    expect(screen.getByText('No documents yet')).toBeTruthy()
    expect(screen.getByRole('button', { name: /New document/ })).toBeTruthy()
  })
  it('creates a document and opens it', async () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: /New document/ }))
    await waitFor(() => screen.getByText('doc page'))
    expect(createDoc).toHaveBeenCalledWith('u1')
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
    expect(searchDocs).toHaveBeenCalledWith('beta receipts', expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), expect.any(Array))
    expect(screen.queryByText('Alpha')).toBeNull()
    expect(screen.getByText('Beta')).toBeTruthy()
  })
  it('says nothing matches when the search finds nothing', async () => {
    vi.mocked(searchDocs).mockResolvedValueOnce({ ids: [], source: 'cloud' })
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
})
