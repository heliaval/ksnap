import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useLibraryView } from './libraryView'

afterEach(() => { localStorage.clear(); vi.restoreAllMocks() })

describe('useLibraryView', () => {
  it('defaults to cards', () => {
    expect(renderHook(() => useLibraryView()).result.current.view).toBe('cards')
  })
  it('reads a stored list back', () => {
    localStorage.setItem('ksnap.libraryView', 'list')
    expect(renderHook(() => useLibraryView()).result.current.view).toBe('list')
  })
  it('stores the choice', () => {
    const { result } = renderHook(() => useLibraryView())
    act(() => result.current.setView('list'))
    expect(result.current.view).toBe('list')
    expect(localStorage.getItem('ksnap.libraryView')).toBe('list')
  })
  it('still switches when storage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full') })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied') })
    const { result } = renderHook(() => useLibraryView())
    expect(result.current.view).toBe('cards')
    act(() => result.current.setView('list'))
    expect(result.current.view).toBe('list')
  })
})
