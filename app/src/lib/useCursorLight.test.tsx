import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { useCursorLight } from './useCursorLight'

const Box = () => <div data-testid="b" ref={useCursorLight<HTMLDivElement>()} />
const mm = (fine: boolean, reduced: boolean) =>
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('pointer: fine') ? fine : q.includes('reduce') ? reduced : false }))
const move = (el: HTMLElement) => {
  el.getBoundingClientRect = () => ({ left: 10, top: 20, width: 100, height: 100 }) as DOMRect
  fireEvent.pointerMove(el, { clientX: 50, clientY: 70, pointerType: 'mouse' })
}

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('useCursorLight', () => {
  it('sets --lx and --ly relative to the element for a fine pointer', () => {
    mm(true, false)
    const { getByTestId } = render(<Box />)
    move(getByTestId('b'))
    expect(getByTestId('b').style.getPropertyValue('--lx')).toBe('40px')
    expect(getByTestId('b').style.getPropertyValue('--ly')).toBe('50px')
  })
  it('does nothing for a coarse pointer', () => {
    mm(false, false)
    const { getByTestId } = render(<Box />)
    move(getByTestId('b'))
    expect(getByTestId('b').style.getPropertyValue('--lx')).toBe('')
  })
  it('does nothing under reduced motion', () => {
    mm(true, true)
    const { getByTestId } = render(<Box />)
    move(getByTestId('b'))
    expect(getByTestId('b').style.getPropertyValue('--lx')).toBe('')
  })
})
