import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import LibraryBackground from './LibraryBackground'

describe('LibraryBackground', () => {
  it('renders a fixed, hidden, non-interactive wrapper holding an aria-hidden canvas', () => {
    const { container } = render(<LibraryBackground />)
    const wrap = container.firstElementChild as HTMLElement
    expect(wrap.getAttribute('aria-hidden')).toBe('true')
    expect(wrap.className).toMatch(/fixed/)
    expect(wrap.className).toMatch(/pointer-events-none/)
    expect(wrap.className).toMatch(/-z-10/)
    expect(wrap.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('does not throw without WebGL2', () => {
    const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    expect(() => render(<LibraryBackground />).unmount()).not.toThrow()
    spy.mockRestore()
  })
})
