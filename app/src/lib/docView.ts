import { useCallback, useEffect, useState } from 'react'

export type DocView = 'table' | 'concise'

const KEY = 'ksnap.docView'
const QUERIES = ['(pointer: fine)', '(prefers-reduced-motion: reduce)', '(min-width: 1024px)']

export function tableAvailable(): boolean {
  if (typeof matchMedia !== 'function') return false
  const [fine, reduce, wide] = QUERIES.map((q) => matchMedia(q).matches)
  return fine && !reduce && wide
}

function stored(): DocView {
  try {
    return localStorage.getItem(KEY) === 'concise' ? 'concise' : 'table'
  } catch {
    return 'table'
  }
}

export function useDocView(): { view: DocView; available: boolean; setView: (v: DocView, save?: boolean) => void } {
  const [available, setAvailable] = useState(tableAvailable)
  const [view, setViewState] = useState<DocView>(stored)

  useEffect(() => {
    if (typeof matchMedia !== 'function') return
    const update = () => setAvailable(tableAvailable())
    const mqs = QUERIES.map((q) => matchMedia(q))
    mqs.forEach((m) => m.addEventListener('change', update))
    update()
    return () => mqs.forEach((m) => m.removeEventListener('change', update))
  }, [])

  const setView = useCallback((v: DocView, save = true) => {
    setViewState(v)
    if (!save) return
    try {
      localStorage.setItem(KEY, v)
    } catch {
      // storage unavailable: keep the in-memory choice
    }
  }, [])

  return { view: available ? view : 'concise', available, setView }
}
