import { useEffect, useState } from 'react'
import { parseQuad, straightenToDataUrl } from './quad'
import type { Quad } from './types'

// ponytail: 30-entry FIFO cache of data URLs ('' = the warp failed); upgrade to a real LRU if re-viewing old pages matters
const cache = new Map<string, string>()
const inflight = new Map<string, Promise<string>>()

// one warp per key however many callers ask; failures resolve to '' so they are cached too
const warp = (ck: string, photo: string, q: Quad) => {
  if (cache.has(ck)) return Promise.resolve(cache.get(ck)!)
  let p = inflight.get(ck)
  if (!p) {
    p = straightenToDataUrl(photo, q).catch(() => '').then((src) => {
      inflight.delete(ck)
      cache.set(ck, src)
      if (cache.size > 30) cache.delete(cache.keys().next().value!)
      return src
    })
    inflight.set(ck, p)
  }
  return p
}

// ponytail: warps on idle after mount, not on scroll into view; add an IntersectionObserver if long documents feel slow
const idle = (fn: () => void) => {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(fn)
    return () => cancelIdleCallback(id)
  }
  const id = setTimeout(fn, 0)
  return () => clearTimeout(id)
}

/** The page photo straightened along its cloud outline, or null until ready and on every failure (the caller then shows the original). */
export function useStraightened(key: string, photo: string | undefined, quad: Quad | null | undefined): string | null {
  const q = parseQuad(quad)
  const ck = photo && q ? `${key}|${photo.length}:${photo.slice(-16)}|${q.join(',')}` : null
  const [done, setDone] = useState<{ key: string; src: string } | null>(null)
  useEffect(() => {
    if (!ck || !photo || !q || cache.has(ck)) return
    let alive = true
    const cancel = idle(() => {
      warp(ck, photo, q).then((src) => { if (alive) setDone({ key: ck, src }) })
    })
    return () => { alive = false; cancel() }
  }, [ck]) // eslint-disable-line react-hooks/exhaustive-deps -- photo and q are read through ck
  return (ck && (cache.get(ck) ?? (done?.key === ck ? done.src : ''))) || null
}
