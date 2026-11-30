import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useWalkthrough, WalkthroughChrome } from '@/components/Walkthrough'

function Harness({ onClose }: { onClose: (finished: boolean) => void }) {
  const w = useWalkthrough(3, onClose)
  return (
    <div>
      <button onClick={w.start}>start</button>
      <output data-testid="s">{String(w.step)}</output>
      <output data-testid="t">{String(w.typed)}</output>
    </div>
  )
}
const key = (k: string, shiftKey = false) => fireEvent.keyDown(window, { key: k, shiftKey })
const s = () => screen.getByTestId('s').textContent
const t = () => screen.getByTestId('t').textContent
const open = (onClose = vi.fn()) => {
  render(<Harness onClose={onClose} />)
  fireEvent.click(screen.getByText('start'))
  return onClose
}

afterEach(cleanup)

describe('useWalkthrough', () => {
  it('Tab first finishes typing, second advances; Shift+Tab goes back', () => {
    open()
    expect(s()).toBe('0')
    expect(t()).toBe('false')
    key('Tab')
    expect(t()).toBe('true')
    expect(s()).toBe('0')
    key('Tab')
    expect(s()).toBe('1')
    expect(t()).toBe('false')
    key('Tab', true)
    expect(s()).toBe('0')
  })
  it('Escape closes once', () => {
    const c = open()
    key('Escape')
    key('Escape')
    expect(c).toHaveBeenCalledTimes(1)
    expect(s()).toBe('null')
  })
  it('continue on the last typed step closes', () => {
    const c = open()
    for (let i = 0; i < 5; i++) key('Tab') // 0 typed, 1, 1 typed, 2, 2 typed
    expect(s()).toBe('2')
    expect(t()).toBe('true')
    expect(c).not.toHaveBeenCalled()
    key('ArrowRight')
    expect(c).toHaveBeenCalledTimes(1)
    expect(c).toHaveBeenCalledWith(true)
  })
  it('Escape closes with finished=false', () => {
    const c = open()
    key('Escape')
    expect(c).toHaveBeenCalledWith(false)
  })
  it('skippable=false hides Skip', () => {
    const props = { step: 0, count: 1, captions: ['a'], typed: true, onTyped: vi.fn(), onContinue: vi.fn(), onClose: vi.fn() }
    const { rerender } = render(<WalkthroughChrome {...props} />)
    expect(screen.getByRole('button', { name: 'Close walkthrough' })).toBeTruthy()
    rerender(<WalkthroughChrome {...props} skippable={false} />)
    expect(screen.queryByRole('button', { name: 'Close walkthrough' })).toBeNull()
  })
  it('ignores keys while closed', () => {
    render(<Harness onClose={vi.fn()} />)
    expect(fireEvent.keyDown(window, { key: 'Tab' })).toBe(true)
  })
})
