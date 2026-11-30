import { useCallback, useEffect, useState } from 'react'
import { THUMB_V } from './thumb'
import type { Doc } from './types'

const MAX_RUNNING = 2

// Module state, keyed by scope (uid) + doc id so one user's results never reach another. ponytail: never evicted; one short string per visible-once document
const memo = new Map<string, Promise<string | null>>() // also the failure cache: a rejection is stored as null
let queue: { key: string; start: () => void }[] = []
let running = 0

/** Tests only. */
export function resetThumbState() {
  memo.clear()
  queue = []
  running = 0
}
export const __resetThumbCache = resetThumbState

const pump = () => {
  while (running < MAX_RUNNING && queue.length) { running++; queue.shift()!.start() }
}

const request = (key: string, load: () => Promise<string | null>) => {
  let p = memo.get(key)
  if (!p) {
    p = new Promise<string | null>((resolve) => {
      queue.push({
        key,
        start: () => {
          load().catch(() => null).then((s) => { resolve(s); running--; pump() })
        },
      })
    })
    memo.set(key, p)
    pump()
  }
  return p
}

// A row scrolled away before its turn is dropped and may be asked for again later.
const cancel = (key: string) => {
  const n = queue.length
  queue = queue.filter((j) => j.key !== key)
  if (queue.length < n) memo.delete(key)
}

/** Drops a deleted document's queued job and remembered result. */
export function forgetThumb(scope: string, docId: string) {
  const key = `${scope}/${docId}`
  cancel(key)
  memo.delete(key)
}

/** The Library thumbnail: doc.thumb when thumbV is THUMB_V (a backfill that made none stores thumbV alone); otherwise (meanwhile showing any older one) made once when the row scrolls into view (at most 2 at a time). `scope` is the uid. */
export function useThumb(doc: Doc, enabled: boolean, load?: (doc: Doc) => Promise<string | null>, scope = '') {
  const [el, setEl] = useState<Element | null>(null)
  const [got, setGot] = useState<{ key: string; src: string | null } | null>(null)
  const ref = useCallback((e: Element | null) => setEl(e), [])
  const key = `${scope}/${doc.id}`
  const active = (doc.thumbV ?? 0) < THUMB_V && enabled && !!load && typeof IntersectionObserver === 'function'

  useEffect(() => {
    if (!active || !el || !load) return
    let alive = true
    const go = () => request(key, () => load(doc)).then((src) => { if (alive) setGot({ key, src }) })
    if (memo.has(key)) { go(); return () => { alive = false } }
    const io = new IntersectionObserver((entries) => {
      const seen = entries.some((e) => e.isIntersecting)
      if (seen) go()
      else if (entries.length) cancel(key)
    }, { rootMargin: '200px' })
    io.observe(el)
    return () => { alive = false; io.disconnect(); cancel(key) }
  }, [active, el, key]) // eslint-disable-line react-hooks/exhaustive-deps -- load and doc are read through key

  return { ref, src: doc.thumb ?? (got?.key === key ? got.src : null) }
}
