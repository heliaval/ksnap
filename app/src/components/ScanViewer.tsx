import { useEffect, useRef, useState } from 'react'
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { maskDigits } from '@/lib/doctype'
import { parseQuad } from '@/lib/quad'
import type { Page } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useStraightened } from '@/lib/useStraightened'
import { Photo } from './PageBlock'

type Loaded = { id: string; src: string | null } | { id: string; failed: true }

function Viewer({ title, pages, startId, photo, masked }: { title: string; pages: Page[] | undefined; startId?: string; photo: (pageId: string) => Promise<string | null>; masked?: boolean }) {
  const [sel, setSel] = useState(startId)
  const [view, setView] = useState<'straightened' | 'original'>('straightened')
  const [loaded, setLoaded] = useState<Loaded>()
  const cache = useRef(new Map<string, string | null>())
  const list = pages ?? []
  const at = Math.max(0, list.findIndex((p) => p.id === sel))
  const page = list[at]
  const id = page?.id

  useEffect(() => {
    if (!id) return
    if (cache.current.has(id)) return setLoaded({ id, src: cache.current.get(id)! })
    let alive = true
    photo(id).then(
      (src) => { cache.current.set(id, src); if (alive) setLoaded({ id, src }) },
      () => { if (alive) setLoaded({ id, failed: true }) },
    )
    return () => { alive = false }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps -- photo is a fresh closure each render

  const go = (to: number) => {
    const next = list[to]
    if (!next) return
    setSel(next.id)
    setView('straightened')
  }
  const res = loaded?.id === id ? loaded : undefined
  const src = res && 'src' in res ? res.src ?? undefined : undefined
  const quad = parseQuad(page?.quad)
  const straight = useStraightened(id ?? '', quad ? src : undefined, quad)
  const shown = straight && view === 'straightened' ? straight : src

  return (
    <DialogContent
      showCloseButton={false}
      className="gap-3 rounded-[6px] bg-card shadow-none md:max-w-3xl md:rounded-[6px]"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(at - 1)
        else if (e.key === 'ArrowRight') go(at + 1)
      }}
    >
      <div className="flex items-center gap-3 pr-1">
        <DialogTitle className="min-w-0 flex-1 truncate font-heading text-[1.125rem] leading-snug font-bold">{masked ? maskDigits(title) : title}</DialogTitle>
        {page && <span className="shrink-0 font-mono text-[0.8125rem] text-muted-foreground">Page {at + 1} of {list.length}</span>}
        <DialogClose render={<Button variant="outline" className="min-h-11 shrink-0" />}>Close</DialogClose>
      </div>
      {!page || !res ? (
        <Skeleton className="aspect-[3/4] max-h-[75dvh] w-full rounded-[6px]" />
      ) : 'failed' in res ? (
        <p className="py-8 text-center text-[0.9375rem] text-muted-foreground">This scan could not be loaded.</p>
      ) : (
        <Photo key={shown} src={shown} alt={`Photo of page ${at + 1}`} blurred={masked} className="max-h-[75dvh] object-contain" />
      )}
      {straight && (
        <div className="space-y-2">
          <div role="group" aria-label="Photo view" className="flex flex-wrap gap-2">
            {(['straightened', 'original'] as const).map((v) => (
              <Button key={v} variant="outline" aria-pressed={view === v} onClick={() => setView(v)} className={cn('min-h-11', view === v && 'bg-accent')}>
                {v === 'straightened' ? 'Straightened' : 'Original'}
              </Button>
            ))}
          </div>
          {view === 'straightened' && <p className="text-[0.8125rem] text-muted-foreground">Outline found in the cloud, straightened on this device</p>}
        </div>
      )}
      {list.length > 1 && (
        <div className="flex justify-between">
          <Button variant="outline" size="icon" className="size-11" aria-label="Previous page" disabled={at === 0} onClick={() => go(at - 1)}><CaretLeftIcon /></Button>
          <Button variant="outline" size="icon" className="size-11" aria-label="Next page" disabled={at === list.length - 1} onClick={() => go(at + 1)}><CaretRightIcon /></Button>
        </div>
      )}
    </DialogContent>
  )
}

export default function ScanViewer({ open, onOpenChange, ...rest }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  pages: Page[] | undefined
  startId?: string
  photo: (pageId: string) => Promise<string | null>
  masked?: boolean
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => onOpenChange(o)}>
      <Viewer {...rest} />
    </Dialog>
  )
}
