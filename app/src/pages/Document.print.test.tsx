import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { Doc, Page } from '@/lib/types'

const state = vi.hoisted(() => ({ doc: null as Doc | null, pages: [] as Page[] }))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))
vi.mock('@/data/docs', () => ({
  listenDoc: vi.fn((_u: string, _d: string, cb: (d: Doc | null) => void) => { cb(state.doc); return () => {} }),
  listenPages: vi.fn((_u: string, _d: string, cb: (p: Page[]) => void) => { cb(state.pages); return () => {} }),
  getImage: vi.fn(async () => 'AAAA'),
  addPage: vi.fn(), retryPage: vi.fn(), updateLine: vi.fn(), applyFix: vi.fn(), setTitle: vi.fn(), acceptGroup: vi.fn(), dismissGroup: vi.fn(), runPending: vi.fn(), backfillMeta: vi.fn(async () => {}), fillTypedFields: vi.fn(async () => {}),
}))
vi.mock('@/ai/repair', () => ({ repairLatex: vi.fn() }))
vi.mock('@/ai/device', () => ({ deviceStatus: vi.fn(async () => 'available'), prepareDevice: vi.fn() }))

import DocumentPage from './Document'

const doc: Doc = { id: 'd1', title: 'Chemistry worksheet', subject: 'Worksheet', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: [], updatedAt: new Date() }
const pages: Page[] = [{
  id: 'p1', index: 0, status: 'done', error: null, model: 'cloud', readMs: 2000,
  groupSuggestion: { docId: 'd9', title: 'Other', pageNumber: 2, source: 'cloud' },
  lines: [
    { label: '1', kind: 'printed', text: 'Balance the equation.', render: 'ok', fix: 'device', edited: false },
    { label: '1', kind: 'handwritten', text: '$2H_2 + O_2$', render: 'ok', fix: null, edited: false },
  ],
}]

beforeEach(() => { state.doc = doc; state.pages = pages })
afterEach(cleanup)

const show = () => render(<MemoryRouter><DocumentPage uid="u1" docId="d1" /></MemoryRouter>)

describe('print', () => {
  it.each(['Overview', 'Pages'])('previews and exports both pages from %s and restores that tab', async (tab) => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    state.pages = [...pages, {
      ...pages[0], id: 'p2', index: 1, groupSuggestion: null,
      lines: [{ ...pages[0].lines[0], text: 'Explain the result.' }],
    }]
    const { container } = show()
    if (tab === 'Pages') fireEvent.click(screen.getByRole('tab', { name: tab }))
    const header = within(container.querySelector('header')!)
    try {
      fireEvent.click(header.getByRole('button', { name: 'Preview print' }))
      const preview = within(container.querySelector('article')!)
      const text = preview.getByText('Balance the equation.')
      const next = preview.getByText('Explain the result.')
      expect(text.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(container.querySelector('article button')).toBeNull()
      fireEvent.click(header.getByRole('button', { name: 'Export' }))
      expect(print).toHaveBeenCalledTimes(1)
      fireEvent.click(header.getByRole('button', { name: 'Close preview' }))
      expect(screen.getByRole('tab', { selected: true }).textContent).toBe(tab)
      expect(container.querySelector('main img')).toBeNull()
    } finally {
      print.mockRestore()
    }
  })

  it('Export calls window.print', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    const { container } = show()
    fireEvent.click(within(container.querySelector('header')!).getByRole('button', { name: 'Export' }))
    expect(print).toHaveBeenCalledTimes(1)
  })
  it('phone bottom bar is hidden in print and its Export prints', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    const { container } = show()
    const bar = container.querySelector('.fixed.bottom-0')!
    expect(bar.getAttribute('data-print')).toBe('hide')
    expect(bar.className).toContain('print:hidden')
    fireEvent.click(within(bar as HTMLElement).getByRole('button', { name: 'Export' }))
    expect(print).toHaveBeenCalledTimes(1)
  })
  it('hides photos, controls and AI labels in print', async () => {
    const { container } = show()
    fireEvent.click(screen.getByRole('tab', { name: 'Pages' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show scan' }))
    await waitFor(() => expect(container.querySelector('img')).toBeTruthy())
    const hidden = [...container.querySelectorAll('[data-print="hide"]')]
    expect(hidden.length).toBeGreaterThan(0)
    for (const el of hidden) expect(el.className).toContain('print:hidden')
    // photo, device control, where-it-ran label and grouping suggestion are all marked
    expect(container.querySelector('img')?.closest('[data-print="hide"]')).toBeTruthy()
    expect(container.querySelector('[role="group"][aria-label="Suggested grouping"]')?.closest('[data-print="hide"]')).toBeTruthy()
  })
  it('resets min-height and the preview card in print', () => {
    const { container } = show()
    expect(container.firstElementChild?.className).toContain('print:min-h-0')
    expect(container.firstElementChild?.className).toContain('print:pb-0')
    fireEvent.click(within(container.querySelector('header')!).getByRole('button', { name: 'Preview print' }))
    const card = container.querySelector('[class*="44rem"]')
    for (const c of ['print:border-0', 'print:bg-transparent', 'print:p-0', 'print:shadow-none']) expect(card?.className).toContain(c)
  })
  it('print view omits where-it-ran labels', () => {
    const { container } = show()
    const article = container.querySelector('article')!
    expect(article.textContent).toContain('Balance the equation.')
    expect(article.textContent).not.toMatch(/Fixed (on device|in cloud)|Filed (on device|in cloud)/)
    expect(article.querySelector('img')).toBeNull()
  })
})
