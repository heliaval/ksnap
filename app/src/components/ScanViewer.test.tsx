import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import ScanViewer from './ScanViewer'
import type { Page } from '@/lib/types'

const straight = vi.hoisted(() => vi.fn<(key: string, photo?: string, quad?: unknown) => string | null>(() => null))
vi.mock('@/lib/useStraightened', () => ({ useStraightened: straight }))

afterEach(() => { cleanup(); straight.mockReset(); straight.mockReturnValue(null) })
const page = (id: string, index: number, over: Partial<Page> = {}): Page => ({ id, index, status: 'done', error: null, lines: [], model: null, readMs: null, groupSuggestion: null, createdAt: new Date(), ...over })
const pages = [page('p1', 0), page('p2', 1)]
const QUAD = [0.1, 0.1, 0.9, 0.1, 0.9, 0.9, 0.1, 0.9]
const setup = (over: Partial<React.ComponentProps<typeof ScanViewer>> = {}) => {
  const photo = vi.fn(async (id: string) => `data:image/jpeg;base64,${id}`)
  const onOpenChange = vi.fn()
  render(<ScanViewer open onOpenChange={onOpenChange} title="Chem notes" pages={pages} photo={photo} {...over} />)
  return { photo, onOpenChange }
}

describe('ScanViewer', () => {
  it('renders nothing when closed', () => {
    setup({ open: false })
    expect(screen.queryByText('Chem notes')).toBeNull()
  })
  it('shows the title, page count, a skeleton, then the image', async () => {
    setup()
    expect(screen.getByText('Chem notes')).toBeTruthy()
    expect(screen.getByText('Page 1 of 2')).toBeTruthy()
    expect(document.querySelector('[data-slot="skeleton"]')).toBeTruthy()
    const img = await screen.findByAltText('Photo of page 1')
    expect(img.getAttribute('src')).toContain('p1')
    expect(document.querySelector('[data-slot="skeleton"]')).toBeNull()
  })
  it('Next and ArrowRight go to page 2 and load its photo once', async () => {
    const { photo } = setup()
    await screen.findByAltText('Photo of page 1')
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    await screen.findByAltText('Photo of page 2')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' })
    await screen.findByAltText('Photo of page 1')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' })
    await screen.findByAltText('Photo of page 2')
    expect(photo.mock.calls.filter(([id]) => id === 'p2')).toHaveLength(1)
  })
  it('starts at startId', async () => {
    setup({ startId: 'p2' })
    expect(screen.getByText('Page 2 of 2')).toBeTruthy()
    await screen.findByAltText('Photo of page 2')
  })
  it('offers no view switch without a quad', async () => {
    setup()
    await screen.findByAltText('Photo of page 1')
    expect(screen.queryByRole('group', { name: 'Photo view' })).toBeNull()
  })
  it('switches between Straightened and Original with a quad', async () => {
    straight.mockReturnValue('data:image/png;base64,STRAIGHT')
    setup({ pages: [page('p1', 0, { quad: QUAD as never })] })
    const img = await screen.findByAltText('Photo of page 1')
    expect(img.getAttribute('src')).toContain('STRAIGHT')
    fireEvent.click(screen.getByRole('button', { name: 'Original' }))
    expect(screen.getByAltText('Photo of page 1').getAttribute('src')).toContain('p1')
  })
  it('blurs the photo when masked', async () => {
    setup({ masked: true })
    expect((await screen.findByAltText('Photo of page 1')).className).toContain('blur-md')
  })
  it('says so when the photo fails to load', async () => {
    setup({ photo: vi.fn().mockRejectedValue(new Error('x')) })
    expect(await screen.findByText('This scan could not be loaded.')).toBeTruthy()
  })
  it('shows a skeleton while pages load', () => {
    setup({ pages: undefined })
    expect(document.querySelector('[data-slot="skeleton"]')).toBeTruthy()
  })
  it('Close calls onOpenChange(false)', async () => {
    const { onOpenChange } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })
})
