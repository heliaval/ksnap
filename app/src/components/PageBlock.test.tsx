import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import PageBlock from './PageBlock'
import GroupSuggestion from './GroupSuggestion'
import type { Page } from '@/lib/types'

afterEach(cleanup)
const page = (over: Partial<Page> = {}): Page => ({ id: 'p', index: 0, status: 'done', error: null, lines: [], model: null, readMs: null, groupSuggestion: null, createdAt: new Date(), ...over })

describe('PageBlock', () => {
  it('shows the first page (index 0) as Page 1', () => {
    render(<PageBlock page={page()} />)
    expect(screen.getByRole('heading', { name: 'Page 1' })).toBeTruthy()
    expect(screen.getByLabelText('Page 1')).toBeTruthy()
  })
  it('offers Retry on a read stuck for over 90 seconds', () => {
    const onRetry = vi.fn()
    render(<PageBlock page={page({ status: 'reading', createdAt: new Date(Date.now() - 120000) })} onRetry={onRetry} />)
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalled()
  })
  it('offers no Retry on a fresh read', () => {
    render(<PageBlock page={page({ status: 'reading', createdAt: new Date() })} />)
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull()
  })
})

describe('GroupSuggestion', () => {
  it('labels a cloud suggestion as cloud', () => {
    render(<GroupSuggestion into="Chem" pageNumber={2} source="cloud" />)
    expect(screen.getByText('Suggested in cloud')).toBeTruthy()
  })
  it('labels a device suggestion as device', () => {
    render(<GroupSuggestion into="Chem" pageNumber={2} source="device" />)
    expect(screen.getByText('Suggested on device')).toBeTruthy()
  })
})
