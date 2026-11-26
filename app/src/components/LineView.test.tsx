import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import LineView from './LineView'
import type { Line } from '@/lib/types'

afterEach(cleanup)
const base: Line = { label: '3', kind: 'handwritten', text: 'plain', render: 'ok', fix: null, edited: false }
const broken = '$\\frac{1}{2$'

describe('LineView', () => {
  it('shows an edited line as written and never repairs on its own', () => {
    const onFix = vi.fn()
    render(<LineView line={{ ...base, text: broken, render: 'failed', edited: true }} onFix={onFix} />)
    expect(screen.getByText(broken)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Fix LaTeX' })).toBeNull()
    expect(onFix).not.toHaveBeenCalled()
  })
  it('shows Fix LaTeX on a failing line and calls onFix on click only', () => {
    const onFix = vi.fn()
    render(<LineView line={{ ...base, text: broken, render: 'failed' }} onFix={onFix} />)
    expect(onFix).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Fix LaTeX' }))
    expect(onFix).toHaveBeenCalledOnce()
  })
  it('starts the edit from the latest text when the line changed while not editing', () => {
    const { rerender } = render(<LineView line={base} />)
    rerender(<LineView line={{ ...base, text: 'from the phone' }} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit line 3' })[0])
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('from the phone')
  })
  it('names where a fix ran', () => {
    render(<LineView line={{ ...base, fix: 'cloud', edited: true }} />)
    expect(screen.getAllByText('Fixed in cloud').length).toBeGreaterThan(0)
  })
  it('hides the gutter label when the text already starts with it', () => {
    render(<LineView line={{ ...base, label: '15.', text: '15. Molecular shape of water' }} />)
    expect(screen.getAllByText(/15\./)).toHaveLength(1)
  })
  it('shows a distinct label in the gutter', () => {
    render(<LineView line={{ ...base, label: '15.', text: 'Molecular shape of water' }} />)
    expect(screen.getByText('15.')).toBeTruthy()
  })
})
