import { useState } from 'react'

export type LibraryView = 'cards' | 'list'

const KEY = 'ksnap.libraryView'

export function useLibraryView() {
  const [view, set] = useState<LibraryView>(() => {
    try { return localStorage.getItem(KEY) === 'list' ? 'list' : 'cards' } catch { return 'cards' }
  })
  const setView = (v: LibraryView) => {
    set(v)
    try { localStorage.setItem(KEY, v) } catch { /* the choice still holds for this visit */ }
  }
  return { view, setView }
}
