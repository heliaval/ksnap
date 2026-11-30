import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Doc } from './types'
import { THUMB_V } from './thumb'
import { resetThumbState, useThumb } from './useThumb'

let observers: { cb: IntersectionObserverCallback; el: Element; opts?: IntersectionObserverInit }[] = []
class FakeIO {
  cb: IntersectionObserverCallback
  opts?: IntersectionObserverInit
  constructor(cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) { this.cb = cb; this.opts = opts }
  observe(el: Element) { observers.push({ cb: this.cb, el, opts: this.opts }) }
  disconnect() { observers = observers.filter((o) => o.cb !== this.cb) }
  unobserve() {}
}
const show = (i = observers.length - 1) => act(async () => observers[i].cb([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver))
const mk = (id: string, thumb?: string, thumbV = thumb ? THUMB_V : undefined) => ({ id, thumb, thumbV, title: '' }) as unknown as Doc
const mount = (d: Doc, enabled: boolean, load?: (d: Doc) => Promise<string | null>, scope = 'u1') => {
  const h = renderHook(() => useThumb(d, enabled, load, scope))
  act(() => h.result.current.ref(document.createElement('div')))
  return h
}

beforeEach(() => { observers = []; resetThumbState(); vi.stubGlobal('IntersectionObserver', FakeIO) })
afterEach(() => vi.unstubAllGlobals())

describe('useThumb', () => {
  it('uses doc.thumb at once, with no observer and no load', () => {
    const load = vi.fn()
    const { result } = mount(mk('a', 'data:t'), true, load)
    expect(result.current.src).toBe('data:t')
    expect(observers).toHaveLength(0)
    expect(load).not.toHaveBeenCalled()
  })
  it('is version 4', () => expect(THUMB_V).toBe(4))
  it('remakes a thumbnail older than THUMB_V, showing the old one meanwhile', async () => {
    const load = vi.fn(async () => 'data:new')
    const { result } = mount(mk('a', 'data:old', 2), true, load)
    expect(result.current.src).toBe('data:old')
    expect(observers).toHaveLength(1)
    await show()
    expect(load).toHaveBeenCalledTimes(1)
  })
  it('does not load a document whose backfill ran and made no thumbnail', () => {
    const load = vi.fn()
    mount(mk('a', undefined, THUMB_V), true, load)
    expect(observers).toHaveLength(0)
    expect(load).not.toHaveBeenCalled()
  })
  it('keeps a thumbnail at THUMB_V', () => {
    mount(mk('a', 'data:t', THUMB_V), true, vi.fn())
    expect(observers).toHaveLength(0)
  })
  it('loads only after the row intersects, with a 200px margin', async () => {
    const load = vi.fn(async () => 'data:made')
    const { result } = mount(mk('a'), true, load)
    expect(load).not.toHaveBeenCalled()
    expect(observers[0].opts?.rootMargin).toBe('200px')
    await show()
    expect(load).toHaveBeenCalledTimes(1)
    expect(result.current.src).toBe('data:made')
  })
  it('never loads when disabled, without a loader, or without IntersectionObserver', () => {
    const load = vi.fn(async () => 'x')
    mount(mk('a'), false, load)
    mount(mk('b'), true)
    vi.stubGlobal('IntersectionObserver', undefined)
    mount(mk('c'), true, load)
    expect(observers).toHaveLength(0)
    expect(load).not.toHaveBeenCalled()
  })
  it('loads once across unmount and remount of the same doc', async () => {
    const load = vi.fn(async () => 'data:made')
    const first = mount(mk('a'), true, load)
    await show()
    first.unmount()
    const second = mount(mk('a'), true, load)
    await act(async () => {})
    expect(load).toHaveBeenCalledTimes(1)
    expect(second.result.current.src).toBe('data:made')
  })
  it('keeps users apart', async () => {
    const load = vi.fn(async () => 'x')
    mount(mk('a'), true, load, 'u1')
    await show()
    mount(mk('a'), true, load, 'u2')
    await show()
    expect(load).toHaveBeenCalledTimes(2)
  })
  it('runs at most two loads at a time', async () => {
    const resolvers: (() => void)[] = []
    const load = vi.fn(() => new Promise<string | null>((r) => resolvers.push(() => r('x'))))
    for (const id of ['1', '2', '3', '4', '5']) { mount(mk(id), true, load); await show() }
    expect(load).toHaveBeenCalledTimes(2)
    await act(async () => resolvers[0]())
    expect(load).toHaveBeenCalledTimes(3)
  })
  it('a rejected load gives null and is not retried', async () => {
    const load = vi.fn(async () => { throw new Error('nope') })
    const first = mount(mk('a'), true, load)
    await show()
    expect(first.result.current.src).toBeNull()
    first.unmount()
    mount(mk('a'), true, load)
    await act(async () => {})
    expect(load).toHaveBeenCalledTimes(1)
  })
})
