import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { toast } from 'sonner'
import type { Doc, Page } from '@/lib/types'

const state = vi.hoisted(() => ({ doc: null as Doc | null, pages: [] as Page[], docCb: (() => {}) as (d: Doc | null) => void }))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))
vi.mock('@/data/docs', () => ({
  listenDoc: vi.fn((_u: string, _d: string, cb: (d: Doc | null) => void) => { state.docCb = cb; cb(state.doc); return () => {} }),
  listenPages: vi.fn((_u: string, _d: string, cb: (p: Page[]) => void) => { cb(state.pages); return () => {} }),
  getImage: vi.fn(async () => 'AAAA'),
  addPage: vi.fn(async () => {}),
  retryPage: vi.fn(async () => {}),
  updateLine: vi.fn(async () => {}),
  applyFix: vi.fn(async () => true),
  setTitle: vi.fn(async () => {}),
  setDocType: vi.fn(async () => {}),
  acceptGroup: vi.fn(async () => {}),
  dismissGroup: vi.fn(async () => {}),
  runPending: vi.fn(async () => {}),
}))
vi.mock('@/ai/repair', () => ({ repairLatex: vi.fn() }))
vi.mock('@/ai/device', () => ({ deviceStatus: vi.fn(async () => 'downloadable'), prepareDevice: vi.fn(async () => {}) }))

import DocumentPage from './Document'
import { acceptGroup, addPage, applyFix, getImage, retryPage, runPending, setDocType, setTitle, updateLine } from '@/data/docs'
import { repairLatex } from '@/ai/repair'
import { deviceStatus, prepareDevice } from '@/ai/device'

const broken = '$\\frac{1}{2$'
const doc: Doc = { id: 'd1', title: 'Chemistry notes', subject: 'Notes', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: [], updatedAt: new Date() }
const page = (over: Partial<Page> = {}): Page => ({
  id: 'p1', index: 0, status: 'done', error: null, model: 'cloud', readMs: 2000, groupSuggestion: null,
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
  it('files immediately when on-device AI is on', async () => {
    vi.mocked(deviceStatus).mockResolvedValueOnce('available')
    state.doc = { ...doc, titleSource: null }
    show()
    await waitFor(() => expect(runPending).toHaveBeenCalledWith('u1', 'd1'))
    expect(runPending).toHaveBeenCalledTimes(1)
  })
  it('waits 30 s before filing in the cloud, and skips it if another device filed meanwhile', async () => {
    vi.useFakeTimers()
    try {
      vi.mocked(deviceStatus).mockResolvedValue('unavailable')
      state.doc = { ...doc, titleSource: null }
      show()
      await act(async () => { await vi.advanceTimersByTimeAsync(0) }) // let the device check resolve and arm the timer
      await act(async () => { await vi.advanceTimersByTimeAsync(29_000) })
      expect(runPending).not.toHaveBeenCalled()
      await act(async () => { await vi.advanceTimersByTimeAsync(1_000) })
      expect(runPending).toHaveBeenCalledTimes(1)
      cleanup()
      vi.clearAllMocks()
      state.pages = [page({ groupChecked: true })]
      show()
      await act(async () => { await vi.advanceTimersByTimeAsync(0) })
      await act(async () => { await vi.advanceTimersByTimeAsync(15_000) })
      act(() => state.docCb({ ...doc, titleSource: 'device' }))
      await act(async () => { await vi.advanceTimersByTimeAsync(30_000) })
      expect(runPending).not.toHaveBeenCalled()
    } finally {
      vi.mocked(deviceStatus).mockResolvedValue('downloadable')
      vi.useRealTimers()
    }
  })
  it('does not file while Nano is downloadable and waiting for a click', async () => {
    state.doc = { ...doc, titleSource: null }
    show()
    await act(async () => {})
    expect(runPending).not.toHaveBeenCalled()
  })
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
    await waitFor(() => expect(applyFix).toHaveBeenCalledWith('u1', 'd1', 'p1', 0, '$\\frac{1}{2}$', 'device', broken))
    expect(vi.mocked(repairLatex).mock.calls[0][0]).toBe(broken)
  })
  it('says so when no fix is found and changes nothing', async () => {
    vi.mocked(repairLatex).mockResolvedValue(null)
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Fix LaTeX' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/could not fix/i)))
    expect(applyFix).not.toHaveBeenCalled()
  })
  it('writes nothing and says so when the line changed during the fix', async () => {
    vi.mocked(repairLatex).mockResolvedValue({ text: '$\frac{1}{2}$', source: 'cloud' })
    vi.mocked(applyFix).mockResolvedValueOnce(false)
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Fix LaTeX' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('This line changed while it was being fixed. Nothing was replaced.'))
    expect(vi.mocked(applyFix).mock.calls[0][6]).toBe(broken)
  })
  it('keeps typed title text when a new live title arrives', () => {
    show()
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'My typing' } })
    act(() => state.docCb({ ...doc, title: 'From the cloud' }))
    expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe('My typing')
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

describe('pending work on the viewing device', () => {
  it('files an untitled finished document when Nano is on here', async () => {
    const { deviceStatus } = await import('@/ai/device')
    vi.mocked(deviceStatus).mockResolvedValueOnce('available')
    state.doc = { ...doc, titleSource: null }
    show()
    await waitFor(() => expect(runPending).toHaveBeenCalledWith('u1', 'd1'))
  })
  it('does nothing without on-device AI or when nothing is pending', async () => {
    state.doc = { ...doc, titleSource: null }
    show()
    await new Promise((r) => setTimeout(r, 30))
    expect(runPending).not.toHaveBeenCalled()
  })
})

describe('Show as', () => {
  const trigger = () => screen.getByRole('button', { name: /show as/i })
  it('shows the effective type, with the manual choice beating the page type', () => {
    state.doc = { ...doc, docTypeUser: 'gift_card' }
    state.pages = [page({ docType: 'receipt' })]
    show()
    expect(trigger().textContent).toContain('Gift card')
  })
  it('lists the six types plus Automatic with the detected type', async () => {
    state.pages = [page({ docType: 'homework' })]
    show()
    fireEvent.click(trigger())
    await screen.findByRole('menuitem', { name: 'Automatic (Homework)' })
    for (const l of ['Sticky note', 'Receipt', 'Homework', 'Gift card', 'Pass or ticket', 'Other']) expect(screen.getByRole('menuitemradio', { name: l })).toBeTruthy()
  })
  it('saves the chosen type', async () => {
    show()
    fireEvent.click(trigger())
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Gift card' }))
    await waitFor(() => expect(setDocType).toHaveBeenCalledWith('u1', 'd1', 'gift_card'))
  })
  it('Automatic clears the choice', async () => {
    state.doc = { ...doc, docTypeUser: 'gift_card' }
    state.pages = [page({ docType: 'receipt' })]
    show()
    fireEvent.click(trigger())
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Automatic (Receipt)' }))
    await waitFor(() => expect(setDocType).toHaveBeenCalledWith('u1', 'd1', null))
  })
  it('says so when the choice did not save', async () => {
    vi.mocked(setDocType).mockRejectedValueOnce(new Error(''))
    show()
    fireEvent.click(trigger())
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Receipt' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('The view did not change. Try again.'))
  })
})
