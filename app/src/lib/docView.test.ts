import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDocView } from './docView'

type Listener = () => void
let state: Record<string, boolean>
let listeners: Record<string, Listener[]>

function stubMatchMedia() {
  vi.stubGlobal('matchMedia', (q: string) => {
    const key = q.includes('pointer') ? 'fine' : q.includes('reduced') ? 'reduce' : 'wide'
    return {
      get matches() { return state[key] },
      addEventListener: (_: string, l: Listener) => { (listeners[key] ??= []).push(l) },
      removeEventListener: (_: string, l: Listener) => { listeners[key] = (listeners[key] ?? []).filter((x) => x !== l) },
    }
  })
}

beforeEach(() => {
  state = { fine: true, reduce: false, wide: true }
  listeners = {}
  localStorage.clear()
  stubMatchMedia()
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('useDocView', () => {
  it('defaults to table when available', () => {
    const { result } = renderHook(() => useDocView())
    expect(result.current).toMatchObject({ view: 'table', available: true })
  })
  it('uses the stored value', () => {
    localStorage.setItem('ksnap.docView', 'concise')
    const { result } = renderHook(() => useDocView())
    expect(result.current.view).toBe('concise')
  })
  it('is concise and unavailable on a coarse pointer', () => {
    state.fine = false
    const { result } = renderHook(() => useDocView())
    expect(result.current).toMatchObject({ view: 'concise', available: false })
  })
  it('flips to concise when reduced motion turns on', () => {
    const { result } = renderHook(() => useDocView())
    act(() => { state.reduce = true; listeners.reduce.forEach((l) => l()) })
    expect(result.current).toMatchObject({ view: 'concise', available: false })
  })
  it('setView(v, false) switches this visit without saving', () => {
    const { result } = renderHook(() => useDocView())
    act(() => result.current.setView('concise', false))
    expect(result.current.view).toBe('concise')
    expect(localStorage.getItem('ksnap.docView')).toBeNull()
  })
  it('setView keeps memory state when storage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full') })
    const { result } = renderHook(() => useDocView())
    act(() => result.current.setView('concise'))
    expect(result.current.view).toBe('concise')
  })
})
