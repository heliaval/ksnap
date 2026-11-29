import { Link } from 'react-router'
import type { ReactNode } from 'react'
import mark from '@/assets/brand/ksnap-mark.svg'
import { detectedType, maskDigits, TYPE_LABEL } from '@/lib/doctype'
import { relativeTime } from '@/components/DocRow'
import { useThumb } from '@/lib/useThumb'
import { cn } from '@/lib/utils'
import type { Doc, DocType } from '@/lib/types'

export const cardShape = (doc: Doc): DocType => doc.docTypeUser ?? detectedType([], doc.subject)

const hideDigits = (t: string) => maskDigits(t).replace(/\d{4,}/g, '••••') // a gift card shows no run of digits at all
const clip = (t: string | undefined, n: number) => (t ?? '').slice(0, n)

/** Grid span per type. Aspect ratios sit on the card, so a picture arriving late never moves the grid. */
const SPAN: Partial<Record<DocType, string>> = {
  ticket_or_pass: 'sm:col-span-2 lg:col-span-2',
  receipt: 'sm:row-span-2',
}
const SIZE: Record<DocType, string> = {
  ticket_or_pass: 'aspect-[1.75/1] sm:aspect-[2.2/1]',
  receipt: 'aspect-[3/5] sm:aspect-auto sm:h-full sm:min-h-[24rem]',
  sticky_note: 'aspect-square',
  gift_card: 'aspect-[1.586/1]',
  homework: 'aspect-[3/4]',
  other: 'aspect-[3/4]',
}

const Pic = ({ src, className }: { src: string; className?: string }) => (
  <img src={src} alt="" loading="lazy" decoding="async" className={cn('size-full min-h-0 rounded-[6px] border border-border object-cover', className)} />
)

const Count = ({ doc }: { doc: Doc }) => (
  <span className="shrink-0"><span className="font-mono tabular-nums">{doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}</span> · {relativeTime(doc.updatedAt)}</span>
)

function Meta({ doc, title }: { doc: Doc; title: ReactNode }) {
  return (
    <span className="mt-2 block shrink-0 px-0.5">
      <span className="block truncate font-page text-[1rem] leading-tight font-medium text-foreground">{title}</span>
      <span className="mt-1 flex items-baseline justify-between gap-2 text-[0.75rem] text-muted-foreground">
        <span className="truncate">{TYPE_LABEL[cardShape(doc)]}</span>
        <Count doc={doc} />
      </span>
    </span>
  )
}

/** Solid-shape stand-in for writing on a page with no picture yet. */
const Bars = ({ widths }: { widths: string[] }) => (
  <span aria-hidden className="flex flex-col gap-2.5">
    {widths.map((w, i) => <span key={i} className={cn('h-1.5 rounded-full bg-border', w)} />)}
  </span>
)

export default function DocCard({ doc, sample = false, below, loadThumb, scope }: {
  doc: Doc
  sample?: boolean
  below?: ReactNode
  loadThumb?: (doc: Doc) => Promise<string | null>
  scope?: string
}) {
  const shape = cardShape(doc)
  const gift = shape === 'gift_card'
  const { ref, src } = useThumb(doc, !gift && !sample, loadThumb, scope)
  const title = gift ? hideDigits(doc.title) : doc.title
  const shown: ReactNode = title || (doc.pageCount > 0 && doc.titleSource === null ? <span className="text-muted-foreground">Filing…</span> : 'Untitled')
  const f = doc.fields ?? {}
  const text = doc.searchText

  let face: ReactNode
  if (shape === 'ticket_or_pass') {
    face = (
      <span className="flex min-h-0 flex-1 overflow-hidden rounded-[6px]">
        <span ref={ref} className="flex w-[38%] shrink-0 items-center justify-center bg-accent p-2">
          {src ? <Pic src={src} /> : <img src={mark} alt="" className="size-10 opacity-70" />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-between p-3 sm:p-4">
          <span className="min-w-0">
            <span className="block text-[0.75rem] text-muted-foreground">{TYPE_LABEL[shape]}</span>
            <span className="mt-1 line-clamp-2 block font-page text-[1.125rem] leading-tight font-bold text-foreground sm:text-[1.375rem]">{f.Event || shown}</span>
            <span className="mt-1.5 block truncate font-mono text-[0.8125rem] text-primary">{[f.Time, f.Seat && `Seat ${f.Seat}`].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="text-[0.75rem] text-muted-foreground"><Count doc={doc} /></span>
        </span>
        <span aria-hidden className="relative flex w-[22%] shrink-0 items-center justify-center border-l-2 border-dashed border-border bg-secondary p-2 text-center">
          <span className="absolute -top-2.5 -left-2.5 size-5 rounded-full border-2 border-border bg-background" />
          <span className="absolute -bottom-2.5 -left-2.5 size-5 rounded-full border-2 border-border bg-background" />
          <span className="font-mono text-[1rem] leading-tight font-semibold tabular-nums text-foreground sm:text-[1.125rem]">{f.Date || '·'}</span>
        </span>
      </span>
    )
  } else if (gift) {
    face = (
      <span className="flex flex-1 flex-col justify-between rounded-[6px] bg-muted p-3">
        <span data-testid="thumb-masked" aria-hidden className="flex items-center justify-between">
          <span className="h-2 w-8 rounded-full bg-border" />
          <span className="font-mono text-[0.9375rem] tracking-[0.25em] text-muted-foreground">•••• ••••</span>
        </span>
        <span>
          <span className="block truncate font-page text-[1.0625rem] font-medium text-foreground">{f.Store ? hideDigits(f.Store) : shown}</span>
          <span className="mt-1 flex items-baseline justify-between gap-2 text-[0.75rem] text-muted-foreground">
            <span>{TYPE_LABEL[shape]}</span>
            {f.Balance && <span className="font-mono tabular-nums text-foreground">{hideDigits(f.Balance)}</span>}
          </span>
        </span>
      </span>
    )
  } else if (shape === 'receipt') {
    face = (
      <>
        <span ref={ref} className="flex min-h-0 flex-1 flex-col border-b-2 border-dashed border-border pb-2">
          {src ? <Pic src={src} /> : (
            <span aria-hidden className="flex flex-1 flex-col gap-3 rounded-[6px] bg-muted/50 p-3">
              <span className="h-1.5 w-1/2 self-center rounded-full bg-border" />
              {['w-full', 'w-5/6', 'w-full', 'w-2/3', 'w-full', 'w-3/4'].map((w, i) => <span key={i} className={cn('h-1.5 rounded-full bg-border', w)} />)}
              <span className="mt-auto h-2 w-2/5 self-end rounded-full bg-muted-foreground/60" />
            </span>
          )}
        </span>
        <span className="mt-2 block shrink-0 px-0.5">
          <span className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 truncate font-page text-[1rem] leading-tight font-medium text-foreground">{f.Store || shown}</span>
            {f.Total && <span className="shrink-0 font-mono text-[0.9375rem] font-medium tabular-nums">{f.Total}</span>}
          </span>
          <span className="mt-1 flex items-baseline justify-between gap-2 text-[0.75rem] text-muted-foreground">
            <span>{TYPE_LABEL[shape]}</span>
            <Count doc={doc} />
          </span>
        </span>
      </>
    )
  } else if (shape === 'sticky_note') {
    face = (
      <>
        <span ref={ref} className="relative flex min-h-0 flex-1 flex-col rounded-[6px] bg-accent p-3 pt-5">
          <span aria-hidden className="absolute top-0 left-1/2 h-2 w-12 -translate-x-1/2 rounded-b-[3px] bg-border" />
          {src ? <Pic src={src} /> : text ? <span className="line-clamp-5 font-page text-[0.9375rem] leading-snug font-medium">{clip(text, 140)}</span> : <Bars widths={['w-4/5', 'w-full', 'w-3/5']} />}
        </span>
        <Meta doc={doc} title={shown} />
      </>
    )
  } else {
    face = (
      <>
        <span ref={ref} className="flex min-h-0 flex-1 overflow-hidden rounded-[6px]">
          {shape === 'homework' && <span aria-hidden className="w-3.5 shrink-0 bg-muted" />}
          {src ? <Pic src={src} /> : (
            <span className="flex min-w-0 flex-1 flex-col gap-2 border border-border p-3">
              <Bars widths={['w-3/5']} />
              {text && <span className="line-clamp-6 font-page text-[0.8125rem] leading-snug text-muted-foreground">{clip(text, 200)}</span>}
            </span>
          )}
        </span>
        <Meta doc={doc} title={shown} />
      </>
    )
  }

  const edge = <span aria-hidden className="absolute inset-0 -z-10 translate-x-[3px] translate-y-[3px] rounded-[6px] border-2 border-border" />
  const body = cn('relative isolate flex flex-col rounded-[6px] border border-border bg-card', shape === 'ticket_or_pass' ? 'p-0' : 'p-2.5', below && ['homework', 'other', 'sticky_note'].includes(shape) ? 'aspect-[3/4] sm:aspect-[8/5]' : SIZE[shape])
  return (
    <div data-shape={shape} className={cn('flex min-w-0 flex-col', SPAN[shape], below && 'sm:col-span-2 lg:col-span-2')}>
      {sample ? (
        <div className={cn(body, 'select-none')}>
          {edge}
          {face}
          <span className="absolute top-3 right-3 rounded-full border border-border bg-background px-2 py-0.5 text-[0.6875rem] text-muted-foreground">Sample</span>
        </div>
      ) : (
        <Link
          to={`/docs/${doc.id}`}
          aria-label={`Open ${doc.title || 'Untitled'}`}
          className={cn(body, 'outline-none transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-fine:hover:-translate-y-0.5 pointer-fine:focus-visible:-translate-y-0.5 pointer-coarse:min-h-11')}
        >
          {edge}
          {face}
        </Link>
      )}
      {below && <div className="mt-4">{below}</div>}
    </div>
  )
}
