import { useEffect, useRef } from 'react'

const media = (q: string) => window.matchMedia?.(q)?.matches ?? false

/** Puts the pointer position inside the element into --lx/--ly (px) and --lo (1 inside, 0 outside) for a cursor-light overlay. Fine pointers without reduced motion only. */
export function useCursorLight<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !media('(pointer: fine)') || media('(prefers-reduced-motion: reduce)')) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--lx', `${e.clientX - r.left}px`)
      el.style.setProperty('--ly', `${e.clientY - r.top}px`)
      el.style.setProperty('--lo', '1')
    }
    const off = () => el.style.setProperty('--lo', '0')
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', off)
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', off) }
  }, [])
  return ref
}
