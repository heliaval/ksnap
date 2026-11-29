import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import TableView from './TableView'
import type { Doc, Line, Page } from '@/lib/types'

afterEach(cleanup)

const ln = (i: number, text = `Line number ${i}`): Line => ({ label: String(i), kind: 'handwritten', text, render: 'ok', fix: null, edited: false })
const pg = (id: string, index: number, lines: Line[], over: Partial<Page> = {}): Page =>
  ({ id, index, status: 'done', error: null, lines, model: 'cloud', readMs: 1, groupSuggestion: null, docType: 'other', ...over })
const doc: Doc = { id: 'd', title: 'Chem notes', subject: 'Chemistry', titleUserSet: false, titleSource: 'device', pageCount: 2, tags: ['chem'], updatedAt: new Date('2026-11-29') }
const base = { doc, photos: { p1: '/a.jpg', p2: '/b.jpg' }, type: 'other' as const, masked: false }

describe('TableView', () => {
  it('renders a button per page and opens it on click and Enter', () => {
    const onOpen = vi.fn()
    render(<TableView {...base} pages={[pg('p1', 0, [ln(1)]), pg('p2', 1, [ln(1)])]} onOpen={onOpen} />)
    expect(screen.getAllByRole('button', { name: /^Page \d, open in Concise view$/ })).toHaveLength(2)
    const second = screen.getByRole('button', { name: 'Page 2, open in Concise view' })
    fireEvent.click(second)
    expect(onOpen).toHaveBeenLastCalledWith('p2')
    fireEvent.keyDown(screen.getByRole('button', { name: 'Page 1, open in Concise view' }), { key: 'Enter' })
    expect(onOpen).toHaveBeenLastCalledWith('p1')
  })

  it('shows 12 lines per transcript and counts the rest', () => {
    const lines = Array.from({ length: 15 }, (_, i) => ln(i + 1))
    render(<TableView {...base} pages={[pg('p1', 0, lines)]} onOpen={() => {}} />)
    expect(screen.getByText('Line number 12')).toBeTruthy()
    expect(screen.queryByText('Line number 13')).toBeNull()
    expect(screen.getByText('+3 more lines')).toBeTruthy()
  })

  it('blurs photos and masks long numbers when masked', () => {
    render(<TableView {...base} masked pages={[pg('p1', 0, [ln(1, 'Card 1234 5678 9012 3456')])]} onOpen={() => {}} />)
    expect(document.querySelector('img')!.className).toContain('blur-md')
    expect(document.body.textContent).not.toContain('9012')
  })

  it('renders the label and type card with no pages, and shows Reading and Error', () => {
    const { rerender } = render(<TableView {...base} pages={[]} onOpen={() => {}} />)
    expect(screen.getByText('Chem notes')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Other card, open in Concise view' })).toBeTruthy()
    rerender(<TableView {...base} pages={[pg('p1', 0, [], { status: 'reading' }), pg('p2', 1, [], { status: 'error' })]} onOpen={() => {}} />)
    expect(screen.getByText('Reading')).toBeTruthy()
    expect(screen.getByText('Error')).toBeTruthy()
  })
})
