import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import Typewriter from './Typewriter'

const typed = () => screen.getByTestId('typewriter-typed').textContent
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms) })

describe('Typewriter', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('reveals the text once', () => {
    render(<Typewriter text="abc" />)
    expect(typed()).toBe('')
    advance(25)
    expect(typed()).toBe('a')
    advance(50)
    expect(typed()).toBe('abc')
    expect(screen.queryByTestId('typewriter-cursor')).toBeNull()
    advance(1000)
    expect(typed()).toBe('abc')
  })

  it('calls onDone once', () => {
    const onDone = vi.fn()
    const { rerender } = render(<Typewriter text="abc" onDone={onDone} />)
    advance(1000)
    expect(onDone).toHaveBeenCalledTimes(1)
    rerender(<Typewriter text="abc" onDone={() => onDone()} />)
    advance(1000)
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('restarts on new text', () => {
    const onDone = vi.fn()
    const { rerender } = render(<Typewriter text="abc" onDone={onDone} />)
    advance(1000)
    rerender(<Typewriter text="xy" onDone={onDone} />)
    expect(typed()).toBe('')
    advance(50)
    expect(typed()).toBe('xy')
    expect(onDone).toHaveBeenCalledTimes(2)
  })

  it('clears timers on unmount', () => {
    const onDone = vi.fn()
    const { unmount } = render(<Typewriter text="abc" onDone={onDone} />)
    advance(25)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
    advance(1000)
    expect(onDone).not.toHaveBeenCalled()
  })

  it('instant shows the full text with no cursor', () => {
    const onDone = vi.fn()
    render(<Typewriter text="abc" instant onDone={onDone} />)
    expect(typed()).toBe('abc')
    expect(screen.queryByTestId('typewriter-cursor')).toBeNull()
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('finishes at once when instant turns on mid-typing', () => {
    const onDone = vi.fn()
    const { rerender } = render(<Typewriter text="abcdef" onDone={onDone} />)
    advance(50)
    expect(typed()).toBe('ab')
    rerender(<Typewriter text="abcdef" onDone={onDone} instant />)
    expect(typed()).toBe('abcdef')
    expect(onDone).toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('shows the cursor while typing', () => {
    render(<Typewriter text="abc" />)
    expect(screen.getByTestId('typewriter-cursor')).toBeTruthy()
  })

  it('gives screen readers the full text from the start', () => {
    const { container } = render(<Typewriter text="abc" />)
    expect(container.querySelector('.sr-only')?.textContent).toBe('abc')
  })

  it('shows a {mark} logo when typing reaches its position, and keeps it out of the text', () => {
    const { container } = render(<Typewriter text="ab {firebase}cd {gemini}ef" />)
    const logos = () => container.querySelectorAll('[data-testid="typewriter-typed"] [data-mark]')
    advance(25 * 3)
    expect(typed()).toBe('ab ')
    expect(logos().length).toBe(0)
    advance(25)
    expect(typed()).toBe('ab c')
    expect([...logos()].map((l) => l.getAttribute('data-mark'))).toEqual(['firebase'])
    advance(1000)
    expect(typed()).toBe('ab cd ef')
    expect(logos().length).toBe(2)
    expect(container.querySelector('.sr-only')!.textContent).toBe('ab cd ef')
    for (const l of logos()) expect(l.getAttribute('aria-hidden')).toBe('true')
  })

  it('instant shows every logo, and the sizing copy has them too', () => {
    const { container } = render(<Typewriter text="a {gemini}b" instant />)
    expect(container.querySelectorAll('[data-mark]').length).toBe(2)
  })
})
