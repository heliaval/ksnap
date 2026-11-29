import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import LibraryScreen from './LibraryScreen'
import type { Doc } from '@/lib/types'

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
    expect(screen.getByRole('main').classList.contains('pb-32')).toBe(true)
    expect(screen.getByRole('main').classList.contains('md:pb-10')).toBe(true)
  })
  it('empty library: inviting state, Add your first document opens the file picker, no prompt bar', () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    const onAddFiles = vi.fn()
    show({ docs: [], onAddFiles })
    expect(screen.getByText('No documents yet')).toBeTruthy()
    expect(screen.queryByRole('search')).toBeNull()
    expect(screen.queryByRole('button', { name: /New document/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Add your first document' }))
    expect(click).toHaveBeenCalledTimes(1)
    const f = new File(['x'], 'a.png', { type: 'image/png' })
    fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [f] } })
    expect(onAddFiles).toHaveBeenCalledWith([f])
    click.mockRestore()
  })
})
