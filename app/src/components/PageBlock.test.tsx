import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import PageBlock from './PageBlock'
import GroupSuggestion from './GroupSuggestion'
import type { Page } from '@/lib/types'

const straight = vi.hoisted(() => vi.fn<(key: string, photo?: string, quad?: unknown) => string | null>(() => null))
vi.mock('@/lib/useStraightened', () => ({ useStraightened: straight }))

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
  it('shows a missing scan only on request and closes it in place', () => {
    render(<PageBlock page={page()} />)
    const show = screen.getByRole('button', { name: 'Show scan' })
    expect(screen.queryByText('Photo not shown here')).toBeNull()
    fireEvent.click(show)
    expect(show.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Photo not shown here')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Hide scan' }))
    expect(screen.queryByText('Photo not shown here')).toBeNull()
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

describe('PageBlock masked', () => {
  const lines = [{ label: '', kind: 'printed' as const, text: '6006 4912 3456 7890', render: 'ok' as const, fix: null, edited: false }]
  it('masks the number, offers no edit control and blurs the photo', () => {
    render(<PageBlock page={page({ lines })} photo="data:image/jpeg;base64,AAAA" masked />)
    expect(screen.getByText('•••• •••• •••• 7890')).toBeTruthy()
    expect(screen.queryByText(/6006/)).toBeNull()
    expect(screen.queryByRole('button', { name: /Edit line/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Show scan' }))
    expect(screen.getByAltText('Photo of page 1').className).toContain('blur-md')
  })
  it('shows the number and the edit control when not masked', () => {
    render(<PageBlock page={page({ lines })} photo="data:image/jpeg;base64,AAAA" />)
    expect(screen.getByText('6006 4912 3456 7890')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Edit line/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Show scan' }))
    expect(screen.getByAltText('Photo of page 1').className).not.toContain('blur-md')
  })
  it('does not open the editor on click while masked', () => {
    render(<PageBlock page={page({ lines })} masked />)
    fireEvent.click(screen.getByText('•••• •••• •••• 7890'))
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})

describe('PageBlock straightened switch', () => {
  const SRC = 'data:image/jpeg;base64,AAAA'
  const FLAT = 'data:image/jpeg;base64,BBBB'
  const quad = [100, 100, 900, 120, 880, 900, 120, 880] as const
  const small = [300, 300, 620, 300, 620, 620, 300, 620] as const
  const img = () => screen.getByAltText('Photo of page 1') as HTMLImageElement
  const CAPTION = 'Outline found in the cloud, straightened on this device'
  const show = () => fireEvent.click(screen.getByRole('button', { name: 'Show scan' }))

  it('shows the straightened photo with a switch and the caption', () => {
    straight.mockReturnValue(FLAT)
    render(<PageBlock page={page({ quad: [...quad] })} photo={SRC} />)
    show()
    expect(screen.getByRole('button', { name: 'Straightened' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Original' }).getAttribute('aria-pressed')).toBe('false')
    expect(img().src).toBe(FLAT)
    expect(screen.getByText(CAPTION)).toBeTruthy()
  })
  it('switches to the original and hides the caption', () => {
    straight.mockReturnValue(FLAT)
    render(<PageBlock page={page({ quad: [...quad] })} photo={SRC} />)
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Original' }))
    expect(screen.getByRole('button', { name: 'Original' }).getAttribute('aria-pressed')).toBe('true')
    expect(img().src).toBe(SRC)
    expect(screen.queryByText(CAPTION)).toBeNull()
  })
  it('offers no switch while the warp is not ready', () => {
    straight.mockReturnValue(null)
    render(<PageBlock page={page({ quad: [...quad] })} photo={SRC} />)
    show()
    expect(screen.queryByRole('button', { name: 'Straightened' })).toBeNull()
    expect(img().src).toBe(SRC)
  })
  it('straightens a quad under a quarter of the photo too', () => {
    straight.mockReturnValue(FLAT)
    render(<PageBlock page={page({ quad: [...small] })} photo={SRC} />)
    show()
    expect(straight).toHaveBeenLastCalledWith('p', SRC, [...small])
    expect(screen.getByRole('button', { name: 'Straightened' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Original' })).toBeTruthy()
    expect(img().src).toBe(FLAT)
  })
  it('keeps the blur in both views when masked', () => {
    straight.mockReturnValue(FLAT)
    render(<PageBlock page={page({ quad: [...quad] })} photo={SRC} masked />)
    show()
    expect(img().className).toContain('blur-md')
    fireEvent.click(screen.getByRole('button', { name: 'Original' }))
    expect(img().className).toContain('blur-md')
  })
})

describe('PageBlock one photo', () => {
  it('renders exactly one image in Straightened and in Original', () => {
    straight.mockReturnValue('data:image/jpeg;base64,BBBB')
    const { container } = render(<PageBlock page={page({ quad: [100, 100, 900, 120, 880, 900, 120, 880] })} photo="data:image/jpeg;base64,AAAA" active />)
    fireEvent.click(screen.getByRole('button', { name: 'Show scan' }))
    expect(screen.getByRole('button', { name: 'Straightened' })).toBeTruthy()
    expect(container.querySelectorAll('img')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Original' }))
    expect(container.querySelectorAll('img')).toHaveLength(1)
  })
})
