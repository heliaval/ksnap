import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { toast } from 'sonner'
import type { Doc, Page } from '@/lib/types'

const state = vi.hoisted(() => ({
  doc: null as Doc | null, pages: [] as Page[], deferPages: false,
  docCb: (() => {}) as (d: Doc | null) => void,
  pagesCb: (() => {}) as (p: Page[]) => void,
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))
vi.mock('@/data/docs', () => ({
  listenDoc: vi.fn((_u: string, _d: string, cb: (d: Doc | null) => void) => { state.docCb = cb; cb(state.doc); return () => {} }),
  listenPages: vi.fn((_u: string, _d: string, cb: (p: Page[]) => void) => {
    state.pagesCb = cb
    if (!state.deferPages) cb(state.pages)
    return () => {}
  }),
  getImage: vi.fn(async () => 'AAAA'),
  deleteDocument: vi.fn(async () => {}),
  addPage: vi.fn(async (_uid: string, _docId: string, _file: File, onAdded?: (id: string) => void) => { onAdded?.('p2') }),
  retryPage: vi.fn(async () => {}),
  updateLine: vi.fn(async () => {}),
  applyFix: vi.fn(async () => true),
  setTitle: vi.fn(async () => {}),
  setDocType: vi.fn(async () => {}),
  acceptGroup: vi.fn(async () => {}),
  dismissGroup: vi.fn(async () => {}),
  runPending: vi.fn(async () => {}),
  backfillMeta: vi.fn(async () => {}), fillTypedFields: vi.fn(async () => {}),
}))
vi.mock('@/ai/repair', () => ({ repairLatex: vi.fn() }))
vi.mock('@/ai/device', () => ({ deviceStatus: vi.fn(async () => 'downloadable'), prepareDevice: vi.fn(async () => {}) }))

import DocumentPage, { resetBackfilled } from './Document'
import { acceptGroup, addPage, applyFix, backfillMeta, deleteDocument, getImage, retryPage, runPending, setDocType, setTitle, updateLine } from '@/data/docs'
import { repairLatex } from '@/ai/repair'
import { deviceStatus, prepareDevice } from '@/ai/device'

const broken = '$\\frac{1}{2$'
const doc: Doc = { id: 'd1', title: 'Chemistry notes', subject: 'Notes', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: [], updatedAt: new Date() }
const page = (over: Partial<Page> = {}): Page => ({
  id: 'p1', index: 0, status: 'done', error: null, model: 'cloud', readMs: 2000, groupSuggestion: null,
  lines: [{ label: '1', kind: 'handwritten', text: broken, render: 'failed', fix: null, edited: false }], ...over,
})
const show = (hash = '') => render(
  <MemoryRouter initialEntries={[`/docs/d1${hash}`]}>
    <Routes>
      <Route path="/docs/d1" element={<DocumentPage uid="u1" docId="d1" />} />
      <Route path="/docs" element={<p>library page</p>} />
      <Route path="/docs/d9" element={<p>target doc</p>} />
    </Routes>
  </MemoryRouter>,
)

const tab = (name: 'Overview' | 'Pages') => screen.getByRole('tab', { name })
const openPages = () => fireEvent.click(tab('Pages'))

beforeEach(() => { resetBackfilled(); state.doc = doc; state.pages = [page()]; state.deferPages = false; vi.clearAllMocks() })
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
  it('shows the live title and loads the photo and shows it in the viewer', async () => {
    show()
    expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe('Chemistry notes')
    openPages()
    expect(screen.queryByAltText('Photo of page 1')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Show scan' }))
    const dialog = await screen.findByRole('dialog', { name: 'Chemistry notes' })
    expect(await within(dialog).findByRole('img', { name: /Photo of page 1/ })).toBeTruthy()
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
    openPages()
    fireEvent.click(screen.getByRole('button', { name: 'Fix LaTeX' }))
    await waitFor(() => expect(applyFix).toHaveBeenCalledWith('u1', 'd1', 'p1', 0, '$\\frac{1}{2}$', 'device', broken))
    expect(vi.mocked(repairLatex).mock.calls[0][0]).toBe(broken)
  })
  it('says so when no fix is found and changes nothing', async () => {
    vi.mocked(repairLatex).mockResolvedValue(null)
    show()
    openPages()
    fireEvent.click(screen.getByRole('button', { name: 'Fix LaTeX' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/could not fix/i)))
    expect(applyFix).not.toHaveBeenCalled()
  })
  it('writes nothing and says so when the line changed during the fix', async () => {
    vi.mocked(repairLatex).mockResolvedValue({ text: '$\frac{1}{2}$', source: 'cloud' })
    vi.mocked(applyFix).mockResolvedValueOnce(false)
    show()
    openPages()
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
    openPages()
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
    expect(tab('Overview').getAttribute('aria-selected')).toBe('true')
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
    fireEvent.click(screen.getByRole('button', { name: 'Details' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Turn on on-device AI' }))
    expect(prepareDevice).toHaveBeenCalled()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Turn on on-device AI' })).toBeNull())
  })
})

describe('document tabs', () => {
  it('waits for the first pages snapshot before choosing Overview', () => {
    state.deferPages = true
    show()
    expect(screen.getByLabelText('Title')).toBeTruthy()
    expect(screen.queryByRole('tab', { selected: true })).toBeNull()
    act(() => state.pagesCb([page({ docType: 'homework' })]))
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Overview')
    expect(within(screen.getByRole('tabpanel', { name: 'Overview' })).queryByLabelText('Assignment')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Fix LaTeX' })).toBeNull()
  })

  it.each([undefined, 'reading', 'error'] as const)('opens Pages for a %s-only snapshot and keeps it when the read finishes', (status) => {
    state.pages = status ? [page({ status, lines: [] })] : []
    show()
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Pages')
    act(() => state.pagesCb([page({ docType: 'homework' })]))
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Pages')
  })

  it('opens mixed reads in Overview and moves focus to Pages from the status action', () => {
    state.pages = [page({ docType: 'homework' }), page({ id: 'p2', index: 1, status: 'error', lines: [] })]
    show()
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Overview')
    fireEvent.click(screen.getByRole('button', { name: /1 page could not be read/i }))
    expect(document.activeElement).toBe(tab('Pages'))
    expect(screen.getByRole('tabpanel', { name: 'Pages' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy()
  })

  it('opens a second-page fragment after its page appears, then respects a manual switch', () => {
    state.deferPages = true
    const second = page({ id: 'p2', index: 1 })
    show('#p2')
    act(() => state.pagesCb([page(), second]))
    const pageTwo = screen.getByRole('region', { name: 'Page 2' })
    expect(pageTwo.closest('[role=tabpanel]')).toBe(screen.getByRole('tabpanel', { name: 'Pages' }))
    fireEvent.click(tab('Overview'))
    act(() => state.pagesCb([page(), second, page({ id: 'p3', index: 2, status: 'reading', lines: [] })]))
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Overview')
  })

  it('keeps an unknown fragment usable', () => {
    show('#missing-page')
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Overview')
    fireEvent.click(screen.getByRole('button', { name: 'View pages' }))
    expect(screen.getByRole('region', { name: 'Page 1' })).toBeTruthy()
  })

  it('keeps a line draft across tabs and still uses the usual save action', () => {
    const first = page({ docType: 'homework', lines: [{ label: '1', kind: 'printed', text: 'old', render: 'ok', fix: null, edited: false }] })
    state.pages = [first]
    show()
    openPages()
    fireEvent.click(screen.getByRole('button', { name: 'Edit line 1' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Edit line 1' }), { target: { value: 'new' } })
    fireEvent.click(tab('Overview'))
    expect(screen.queryByRole('textbox', { name: 'Edit line 1' })).toBeNull()
    openPages()
    expect((screen.getByRole('textbox', { name: 'Edit line 1' }) as HTMLTextAreaElement).value).toBe('new')
    fireEvent.click(screen.getByRole('button', { name: 'Save line' }))
    expect(updateLine).toHaveBeenCalledWith('u1', 'd1', 'p1', 0, 'new')
    act(() => state.pagesCb([{ ...first, lines: [{ ...first.lines[0], text: 'new', edited: true }] }]))
    fireEvent.click(tab('Overview'))
    openPages()
    expect(within(screen.getByRole('tabpanel', { name: 'Pages' })).getByText('new', { exact: false })).toBeTruthy()
  })

  it('selects tabs with arrow keys and Home and End', async () => {
    show()
    act(() => tab('Overview').focus())
    fireEvent.keyDown(tab('Overview'), { key: 'ArrowRight' })
    await waitFor(() => expect(document.activeElement).toBe(tab('Pages')))
    expect(tab('Pages').getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(tab('Pages'), { key: 'Home' })
    await waitFor(() => expect(document.activeElement).toBe(tab('Overview')))
    fireEvent.keyDown(tab('Overview'), { key: 'End' })
    await waitFor(() => expect(document.activeElement).toBe(tab('Pages')))
    fireEvent.keyDown(tab('Pages'), { key: 'ArrowLeft' })
    await waitFor(() => expect(tab('Overview').getAttribute('aria-selected')).toBe('true'))
  })

  it('leaves Overview open when the picker is canceled or the file is rejected', () => {
    const { container } = show()
    const input = container.querySelector('input[type=file]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [] } })
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.heic', { type: 'image/heic' })] } })
    expect(addPage).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith('File not added', expect.anything())
    expect(tab('Overview').getAttribute('aria-selected')).toBe('true')
  })

  it('selects the added page by ID once saved, even when another page arrives first', () => {
    let added!: (id: string) => void
    vi.mocked(addPage).mockImplementationOnce(async (_u, _d, _f, onAdded) => { added = onAdded! })
    const { container } = show()
    const input = container.querySelector('input[type=file]') as HTMLInputElement
    const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' })
    fireEvent.change(input, { target: { files: [file] } })
    expect(addPage).toHaveBeenCalledWith('u1', 'd1', file, expect.any(Function))
    act(() => state.pagesCb([page(), page({ id: 'remote', index: 1 })]))
    expect(tab('Overview').getAttribute('aria-selected')).toBe('true')
    act(() => added('p2'))
    expect(tab('Pages').getAttribute('aria-selected')).toBe('true')
    act(() => state.pagesCb([page(), page({ id: 'remote', index: 1 }), page({ id: 'p2', index: 2, status: 'reading', lines: [] })]))
    expect(screen.getByRole('region', { name: 'Page 3' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Page 2' })).toBeNull()
  })

  it('changes the selected page with the selector, and Show scan opens the viewer on that page', async () => {
    state.pages = [page(), page({ id: 'p2', index: 1 })]
    show()
    openPages()
    fireEvent.change(screen.getByRole('combobox', { name: 'Select page' }), { target: { value: 'p2' } })
    expect(screen.getByRole('region', { name: 'Page 2' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Page 1' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Show scan' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Page 2 of 2')).toBeTruthy()
    expect(await within(dialog).findByAltText('Photo of page 2')).toBeTruthy()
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
  const showDetails = () => { show(); fireEvent.click(screen.getByRole('button', { name: 'Details' })) }
  const trigger = () => screen.getByRole('button', { name: /show as/i })
  it('shows the effective type, with the manual choice beating the page type', () => {
    state.doc = { ...doc, docTypeUser: 'gift_card' }
    state.pages = [page({ docType: 'receipt' })]
    showDetails()
    expect(trigger().textContent).toContain('Gift card')
  })
  it('lists the six types plus Automatic with the detected type', async () => {
    state.pages = [page({ docType: 'homework' })]
    showDetails()
    fireEvent.click(trigger())
    await screen.findByRole('menuitem', { name: 'Automatic (Homework)' })
    for (const l of ['Sticky note', 'Receipt', 'Homework', 'Gift card', 'Pass or ticket', 'Other']) expect(screen.getByRole('menuitemradio', { name: l })).toBeTruthy()
  })
  it('saves the chosen type', async () => {
    showDetails()
    fireEvent.click(trigger())
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Gift card' }))
    await waitFor(() => expect(setDocType).toHaveBeenCalledWith('u1', 'd1', 'gift_card'))
  })
  it('Automatic clears the choice', async () => {
    state.doc = { ...doc, docTypeUser: 'gift_card' }
    state.pages = [page({ docType: 'receipt' })]
    showDetails()
    fireEvent.click(trigger())
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Automatic (Receipt)' }))
    await waitFor(() => expect(setDocType).toHaveBeenCalledWith('u1', 'd1', null))
  })
  it('says so when the choice did not save', async () => {
    vi.mocked(setDocType).mockRejectedValueOnce(new Error(''))
    showDetails()
    fireEvent.click(trigger())
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Receipt' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('The view did not change. Try again.'))
  })
})

describe('Add to calendar', () => {
  const ticket = { ...doc, title: 'Volunteer Ticket - Admit One', docType: 'ticket_or_pass' as const }
  const dated = (text: string) => page({ lines: [{ label: '', kind: 'printed', text, render: 'ok', fix: null, edited: false } as Page['lines'][number]] })
  it('is offered for a ticket with a date', () => {
    state.doc = ticket
    state.pages = [dated('Valid Dec 3, 2099 7 PM')]
    show()
    expect(screen.getByRole('button', { name: 'Add to calendar' })).toBeTruthy()
  })
  it('is not offered for a gift card', () => {
    state.doc = { ...ticket, docTypeUser: 'gift_card', fields: { Expiry: 'Dec 31, 2099' } }
    state.pages = [dated('Valid Dec 3, 2099 7 PM')]
    show()
    expect(screen.queryByRole('button', { name: 'Add to calendar' })).toBeNull()
  })
})

describe('Document deletion', () => {
  it('returns to the Library only after a successful deletion', async () => {
    let finish!: () => void
    vi.mocked(deleteDocument).mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve }))
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Delete the document Chemistry notes?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    expect(deleteDocument).toHaveBeenCalledWith('u1', 'd1')
    act(() => state.docCb(null))
    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(screen.queryByText('library page')).toBeNull()
    await act(async () => finish())
    expect(await screen.findByText('library page')).toBeTruthy()
  })

  it('stays on the document if deletion fails', async () => {
    vi.mocked(deleteDocument).mockRejectedValueOnce(new Error('offline'))
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Could not delete the document. Try again.'))
    expect(screen.queryByText('library page')).toBeNull()
    expect(screen.getByDisplayValue('Chemistry notes')).toBeTruthy()
  })

  it('backfills labels and fields once per document, without on-device AI', async () => {
    show()
    await waitFor(() => expect(backfillMeta).toHaveBeenCalledWith('u1', 'd1'))
    act(() => state.pagesCb([page({ lines: [] })]))
    await act(async () => {})
    expect(backfillMeta).toHaveBeenCalledTimes(1)
  })

  it('backfills once per session, not once per visit', async () => {
    show().unmount()
    show()
    await act(async () => {})
    expect(backfillMeta).toHaveBeenCalledTimes(1)
  })

  it('does not backfill a document whose first page has labels', async () => {
    state.pages = [page({ labels: [] })]
    show()
    await act(async () => {})
    expect(backfillMeta).not.toHaveBeenCalled()
  })
})
