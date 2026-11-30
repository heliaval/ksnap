import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { MotionValue } from 'motion/react'
import TearTicket from './tear-ticket'

// Springs become plain motion values so a tilt lands at once; the last two created are the tilt.
const springs: MotionValue<number>[] = []
vi.mock('motion/react', async (orig) => {
  const m = await orig<typeof import('motion/react')>()
  return {
    ...m,
    useSpring: (v: number) => {
      const mv = m.useMotionValue(v)
      springs.push(mv)
      return mv
    },
  }
})

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})
afterEach(cleanup)

describe('TearTicket', () => {
  it('fires onTear when Enter is pressed on the stub', () => {
    const onTear = vi.fn()
    render(<TearTicket onTear={onTear}>Body</TearTicket>)
    fireEvent.keyDown(screen.getByRole('button', { name: 'Tear off the stub' }), { key: 'Enter' })
    expect(onTear).toHaveBeenCalledTimes(1)
  })
  it('hides the stub from assistive tech when torn', () => {
    render(<TearTicket torn>Body</TearTicket>)
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('leans part way near the edge and rests flat beyond the reach', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      { left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON() {} } as DOMRect,
    )
    render(<TearTicket tiltMax={12} tiltReach={120}>Body</TearTicket>)
    const [tiltX, tiltY] = springs.slice(-2)
    const move = (x: number, y: number) =>
      act(() => {
        window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y }))
      })
    move(240, 50) // 40px off the right edge
    expect(tiltY.get()).toBeGreaterThan(0)
    expect(tiltY.get()).toBeLessThan(12)
    move(1000, 1000)
    expect(tiltX.get()).toBe(0)
    expect(tiltY.get()).toBe(0)
    vi.restoreAllMocks()
  })
})
