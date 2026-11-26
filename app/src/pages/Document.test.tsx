import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { toast } from 'sonner'
import type { Doc, Page } from '@/lib/types'

const state = vi.hoisted(() => ({ doc: null as Doc | null, pages: [] as Page[] }))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))
vi.mock('@/data/docs', () => ({
  listenDoc: vi.fn((_u: string, _d: string, cb: (d: Doc | null) => void) => { cb(state.doc); return () => {} }),
  listenPages: vi.fn((_u: string, _d: string, cb: (p: Page[]) => void) => { cb(state.pages); return () => {} }),
  getImage: vi.fn(async () => 'AAAA'),
  addPage: vi.fn(async () => {}),
  retryPage: vi.fn(async () => {}),
  updateLine: vi.fn(async () => {}),
  applyFix: vi.fn(async () => {}),
  setTitle: vi.fn(async () => {}),
  acceptGroup: vi.fn(async () => {}),
  dismissGroup: vi.fn(async () => {}),
}))
vi.mock('@/ai/repair', () => ({ repairLatex: vi.fn() }))
vi.mock('@/ai/device', () => ({ deviceStatus: vi.fn(async () => 'downloadable'), prepareDevice: vi.fn(async () => {}) }))

import DocumentPage from './Document'
import { acceptGroup, addPage, applyFix, getImage, retryPage, setTitle, updateLine } from '@/data/docs'
import { repairLatex } from '@/ai/repair'
import { prepareDevice } from '@/ai/device'

const broken = '$\\frac{1}{2$'
const doc: Doc = { id: 'd1', title: 'Chemistry notes', subject: 'Notes', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: [], updatedAt: new Date() }
const page = (over: Partial<Page> = {}): Page => ({
  id: 'p1', index: 1, status: 'done', error: null, model: 'cloud', readMs: 2000, groupSuggestion: null,
  lines: [{ label: '1', kind: 'handwritten', text: broken, render: 'failed', fix: null, edited: false }], ...over,
})
const show = () => render(
  <MemoryRouter initialEntries={['/docs/d1']}>
    <Routes>
      <Route path="/docs/d1" element={<DocumentPage uid="u1" docId="d1" />} />
      <Route path="/docs/d9" element={<p>target doc</p>} />
    </Routes>
  </MemoryRouter>,
)

beforeEach(() => { state.doc = doc; state.pages = [page()]; vi.clearAllMocks() })
afterEach(cleanup)

describe('Document page', () => {
  it('shows the live title and loads the photo once per page', async () => {
    show()
    expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe('Chemistry notes')
    await waitFor(() => expect(screen.getAllByRole('img', { name: /Photo of page 1/ }).length).toBeGreaterThan(0))
    expect(getImage).toHaveBeenCalledTimes(1)
    expect(getImage).toHaveBeenCalledWith('u1', 'd1', 'p1')
  })
  it('saves a changed title as the user', () => {
    show()
    const t = screen.getByLabelText('Title')
    fireEvent.change(t, { target: { value: 'Lab 4' } })
    fireEvent.blur(t)
    expect(setTitle).toHaveBeenCalledWith('u1', 'd1', 'Lab 4', 'Notes', 'user')
  })
  it('fixes a failing line and records where the fix ran', async () => {
    vi.mocked(repairLatex).mockResolvedValue({ text: '$\\frac{1}{2}$', source: 'device' })
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Fix LaTeX' }))
    await waitFor(() => expect(applyFix).toHaveBeenCalledWith('u1', 'd1', 'p1', 0, '$\\frac{1}{2}$', 'device'))
    expect(vi.mocked(repairLatex).mock.calls[0][0]).toBe(broken)
  })
  it('says so when no fix is found and changes nothing', async () => {
    vi.mocked(repairLatex).mockResolvedValue(null)
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Fix LaTeX' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/could not fix/i)))
    expect(applyFix).not.toHaveBeenCalled()
  })
  it('saves an inline line edit', () => {
    state.pages = [page({ lines: [{ label: '1', kind: 'printed', text: 'old', render: 'ok', fix: null, edited: false }] })]
    show()
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit line 1' })[0])
    fireEvent.change(screen.getByRole('textbox', { name: 'Edit line 1' }), { target: { value: 'new' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save line' }))
    expect(updateLine).toHaveBeenCalledWith('u1', 'd1', 'p1', 0, 'new')
  })
  it('retries an error page', () => {
    state.pages = [page({ status: 'error', error: 'Could not read', lines: [] })]
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(retryPage).toHaveBeenCalledWith('u1', 'd1', 'p1')
  })
  it('shows an addPage failure as a toast', async () => {
    vi.mocked(addPage).mockRejectedValueOnce(new Error('The photo is too large'))
    const { container } = show()
    const input = container.querySelector('input[type=file]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] } })
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('The photo is too large'))
  })
  it('keeps the grouping card, disabled, until the change is saved, then opens the target', async () => {
    state.pages = [page({ groupSuggestion: { docId: 'd9', title: 'Biology', pageNumber: 2, source: 'device' } })]
    let done!: () => void
    vi.mocked(acceptGroup).mockReturnValue(new Promise<void>((r) => { done = r }))
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Add to that document' }))
    expect((screen.getByRole('button', { name: 'Add to that document' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Keep separate' }) as HTMLButtonElement).disabled).toBe(true)
    done()
    await waitFor(() => expect(screen.getByText('target doc')).toBeTruthy())
  })
  it('turns on on-device AI from the button', async () => {
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'Turn on on-device AI' }))
    expect(prepareDevice).toHaveBeenCalled()
    await waitFor(() => expect(screen.getByText('On-device AI is on')).toBeTruthy())
  })
})
