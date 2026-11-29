import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ImageIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { coversPage, parseQuad } from '@/lib/quad'
import { readIsStale } from '@/lib/stale'
import type { Page } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useStraightened } from '@/lib/useStraightened'
import LineView from './LineView'
import WhereLabel from './WhereLabel'

const BLUR = 'blur-md select-none pointer-events-none'

/** `blurred` hides the photo behind a CSS blur, clipped to its own box. */
export function Photo({ src, alt, className, small, blurred }: { src?: string; alt: string; className?: string; small?: boolean; blurred?: boolean }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed)
    return (
      <div data-print="hide" className={cn('print:hidden flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 rounded-[6px] border border-border bg-muted text-[0.8125rem] text-muted-foreground', className)}>
        <ImageIcon className="size-6" />
        {!small && 'Photo not shown here'}
      </div>
    )
  const img = <img data-print="hide" src={src} alt={alt} draggable={blurred ? false : undefined} aria-hidden={blurred || undefined} onError={() => setFailed(true)} className={cn('w-full rounded-[6px] border border-border object-cover print:hidden', className, blurred && BLUR)} />
  return blurred ? <div className="overflow-hidden rounded-[6px]">{img}</div> : img
}

const widths = ['w-11/12', 'w-4/5', 'w-full', 'w-3/5', 'w-5/6', 'w-2/3']

export default function PageBlock({
  page, photo, arrive = false, masked = false, editing, onEditLine, onFixLine, onRetry,
}: {
  page: Page
  photo?: string
  arrive?: boolean
  masked?: boolean
  editing?: number
  onEditLine?: (line: number, text: string) => void
  onFixLine?: (line: number) => void
  onRetry?: () => void
}) {
  const [showPhoto, setShowPhoto] = useState(false)
  const [view, setView] = useState<'straightened' | 'original'>('straightened')
  const straight = useStraightened(page.id, photo, ((q) => (q && coversPage(q) ? q : null))(parseQuad(page.quad)))
  const still = useReducedMotion()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (page.status !== 'reading') return
    const t = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(t)
  }, [page.status])
  const stuck = readIsStale(page, now)
  return (
    <section id={page.id} aria-label={`Page ${page.index + 1}`} className="scroll-mt-4 border-t border-border py-6 md:grid md:grid-cols-12 md:gap-x-10">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 md:col-span-12 md:mb-5">
        <h2 className="text-[1.125rem] font-medium">Page <span className="font-mono">{page.index + 1}</span></h2>
        <motion.span key={page.status} initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="flex items-center gap-2 text-[0.8125rem] text-muted-foreground">
          {page.status === 'reading' && 'Reading'}
          {page.status === 'error' && <span className="text-destructive">Could not read</span>}
          {page.status === 'done' && (
            <>
              <WhereLabel where="cloud">Read in cloud</WhereLabel>
              {page.readMs != null && <span className="font-mono tabular-nums">{(page.readMs / 1000).toFixed(1)} s</span>}
            </>
          )}
        </motion.span>
        {page.status === 'done' && (
          <span className="basis-full text-[0.8125rem] text-muted-foreground md:ml-auto md:basis-auto">
            <span>Printed in grey</span> · <span className="font-medium text-foreground">handwriting in black</span>
          </span>
        )}
        <Button variant="ghost" size="xs" className="ml-auto md:hidden" onClick={() => setShowPhoto((v) => !v)}>
          {showPhoto ? 'Hide photo' : 'Show photo'}
        </Button>
      </div>

      <div className={cn('md:col-span-5 md:block', showPhoto ? 'mb-4 block' : 'hidden')}>
        <div className="md:sticky md:top-4">
          <Photo src={straight && view === 'straightened' ? straight : photo} alt={`Photo of page ${page.index + 1}`} blurred={masked} />
          {straight && (
            <div className="mt-3 space-y-2">
              <div role="group" aria-label="Photo view" className="flex gap-2">
                {(['straightened', 'original'] as const).map((v) => (
                  <Button key={v} variant="outline" aria-pressed={view === v} onClick={() => setView(v)} className={cn('h-11 md:h-8', view === v && 'bg-accent')}>
                    {v === 'straightened' ? 'Straightened' : 'Original'}
                  </Button>
                ))}
              </div>
              {view === 'straightened' && <p className="text-[0.8125rem] text-muted-foreground">Outline found in the cloud, straightened on this device</p>}
            </div>
          )}
        </div>
      </div>

      <div className="md:col-span-7" aria-busy={page.status === 'reading'}>
        {stuck && (
          <div role="alert" className="mb-4 space-y-3 rounded-[6px] border border-border bg-card p-4">
            <p className="text-[0.9375rem]">This is taking longer than it should. The phone may have gone to sleep.</p>
            <Button variant="outline" onClick={onRetry}>Retry</Button>
          </div>
        )}
        {page.status === 'reading' && (
          <div className="space-y-3 py-1" aria-label="Reading this page">
            {widths.map((w, i) => (
              <div key={i} className="grid grid-cols-[3rem_1fr] gap-x-3">
                <Skeleton className="ml-auto h-4 w-6" />
                <Skeleton className={cn('h-4', w)} />
              </div>
            ))}
          </div>
        )}
        {page.status === 'error' && (
          <div role="alert" className="space-y-3 rounded-[6px] border border-destructive/60 bg-card p-4">
            <p className="text-[0.9375rem] text-destructive">{page.error ?? 'This page could not be read.'}</p>
            <Button variant="outline" onClick={onRetry}>Retry</Button>
          </div>
        )}
        {page.status === 'done' &&
          page.lines.map((line, i) => (
            <motion.div
              key={`${i}-${line.text}`}
              initial={arrive && !still ? { opacity: 0, y: 6 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: arrive ? i * 0.04 : 0 }}
            >
              <LineView line={line} masked={masked} defaultEditing={editing === i} onSave={(t) => onEditLine?.(i, t)} onFix={() => onFixLine?.(i)} />
            </motion.div>
          ))}
      </div>
    </section>
  )
}
