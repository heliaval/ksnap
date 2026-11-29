import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useStraightened } from './useStraightened'

// The warp is a plain function behind a spy that returns nothing: vitest's result tracking reports a spied rejection as unhandled.
const m = vi.hoisted(() => ({ calls: vi.fn(), impl: (() => Promise.resolve('')) as () => Promise<string> }))
vi.mock('./quad', async (orig) => ({ ...(await orig<typeof import('./quad')>()), straightenToDataUrl: () => { m.calls(); return m.impl() } }))
const Q: [number, number, number, number, number, number, number, number] = [100, 100, 900, 120, 880, 900, 120, 880]

// each call takes the next answer; the last one repeats
const answer = (...fns: (() => Promise<string>)[]) => { m.impl = () => (fns.length > 1 ? fns.shift()! : fns[0])() }

beforeEach(() => m.calls.mockReset())

describe('useStraightened', () => {
  it('is null without a photo or with an invalid quad, and never warps', async () => {
    const a = renderHook(() => useStraightened('a', undefined, Q))
    const b = renderHook(() => useStraightened('b', 'p.jpg', [1, 2, 3] as never))
    await new Promise((r) => setTimeout(r, 20))
    expect(a.result.current).toBeNull()
    expect(b.result.current).toBeNull()
    expect(m.calls).not.toHaveBeenCalled()
  })
  it('returns the data URL once the warp resolves', async () => {
    answer(() => Promise.resolve('data:ok'))
    const { result } = renderHook(() => useStraightened('c', 'p.jpg', Q))
    expect(result.current).toBeNull()
    await waitFor(() => expect(result.current).toBe('data:ok'))
  })
  it('stays null when the warp rejects', async () => {
    answer(() => Promise.reject(new Error('no canvas')))
    const { result } = renderHook(() => useStraightened('d', 'p.jpg', Q))
    await waitFor(() => expect(m.calls).toHaveBeenCalled())
    await new Promise((r) => setTimeout(r, 20))
    expect(result.current).toBeNull()
  })
  it('never returns an older photo result after the key changes', async () => {
    let resolveOld!: (v: string) => void
    answer(() => new Promise((r) => (resolveOld = r)), () => Promise.resolve('data:new'))
    const { result, rerender } = renderHook(({ k }) => useStraightened(k, 'p.jpg', Q), { initialProps: { k: 'e1' } })
    await waitFor(() => expect(m.calls).toHaveBeenCalledTimes(1))
    rerender({ k: 'e2' })
    resolveOld('data:old')
    await waitFor(() => expect(result.current).toBe('data:new'))
    expect(result.current).not.toBe('data:old')
  })
  it('shares one warp between concurrent callers', async () => {
    answer(() => Promise.resolve('data:shared'))
    const a = renderHook(() => useStraightened('f', 'p.jpg', Q))
    const b = renderHook(() => useStraightened('f', 'p.jpg', Q))
    await waitFor(() => expect(a.result.current).toBe('data:shared'))
    await waitFor(() => expect(b.result.current).toBe('data:shared'))
    expect(m.calls).toHaveBeenCalledTimes(1)
  })
  it('caches a rejection across remounts', async () => {
    answer(() => Promise.reject(new Error('no canvas')))
    const a = renderHook(() => useStraightened('g', 'p.jpg', Q))
    await waitFor(() => expect(m.calls).toHaveBeenCalledTimes(1))
    await new Promise((r) => setTimeout(r, 20))
    a.unmount()
    const b = renderHook(() => useStraightened('g', 'p.jpg', Q))
    await new Promise((r) => setTimeout(r, 20))
    expect(b.result.current).toBeNull()
    expect(m.calls).toHaveBeenCalledTimes(1)
  })
})
