import { Link } from 'react-router'
import type { CSSProperties, ReactNode } from 'react'
import { motion } from 'motion/react'
import { ScanIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import mark from '@/assets/brand/ksnap-mark.svg'
import CalendarButton from '@/components/CalendarButton'
import { cardShape, maskDigits, TYPE_LABEL } from '@/lib/doctype'
import { shortDate, stubDate } from '@/lib/date'
import { useThumb } from '@/lib/useThumb'
import { useCursorLight } from '@/lib/useCursorLight'
import { useProximityTilt } from '@/lib/useProximityTilt'
import { PAPER_TINT } from '@/lib/paper'
import { cn } from '@/lib/utils'
import type { Doc, DocType } from '@/lib/types'

const hideDigits = (t: string) => maskDigits(t).replace(/\d{4,}/g, '••••') // a gift card shows no run of digits at all
const clip = (t: string | undefined, n: number) => (t ?? '').slice(0, n)

/** Every card in a row has one height: four fifths of a column's width (--card-h, set by DocGrid), so a row lines up whatever the types.
 *  It sits on the card, so a picture arriving late never moves the grid. */
export const CARD_H = 'h-(--card-h)'

/** Most lean (degrees) toward a nearby fine pointer. Full sheets stay flat. */
export const TILT: Record<DocType, number> = { ticket_or_pass: 12, sticky_note: 6, receipt: 6, gift_card: 6, homework: 0, other: 0 }

/** Faint neutral cursor light; its parent carries --lx/--ly/--lo from useCursorLight. */
export const Light = () => (
  <span aria-hidden data-cursor-light className="pointer-events-none absolute inset-0 z-10 hidden transition-opacity duration-150 pointer-fine:block motion-reduce:hidden" style={{ opacity: 'var(--lo, 0)', mixBlendMode: 'soft-light', background: 'radial-gradient(140px circle at var(--lx, 50%) var(--ly, 50%), rgb(255 255 255 / 0.12), rgb(255 255 255 / 0) 65%)' }} />
)

const Pic = ({ src, className, style }: { src: string; className?: string; style?: CSSProperties }) => (
  <img src={src} alt="" loading="lazy" decoding="async" style={style} className={cn('block size-full min-h-0 rounded-[6px] object-contain', className)} />
)

/** The print inside the white mat: a hairline frame, paper tint behind the picture or ruling. */
const FRAME = 'rounded-[6px] border border-border'

/** The flat ticket's stub width; TicketCard draws the same share (24%, at most 200px). */
const STUB = 'w-[24%] max-w-[200px]'

/** A ticket photo on a white mat that hugs it: whole, never cropped, no empty bands. */
export const MAT = 'block max-h-full max-w-full rounded-[6px] border border-border bg-card object-contain p-1.5'

// ruling is solid ink at 12%, hard stops only
const INK = 'rgb(27 33 23 / 0.12)'
const RULING: Record<string, string> = {
  lined: `repeating-linear-gradient(to bottom, transparent 0 21px, ${INK} 21px 22px)`,
  grid: `repeating-linear-gradient(to bottom, transparent 0 21px, ${INK} 21px 22px), repeating-linear-gradient(to right, transparent 0 21px, ${INK} 21px 22px)`,
  dotted: `radial-gradient(circle, ${INK} 0 1.2px, transparent 1.5px)`,
}
/** What shows in the picture's place before it arrives: the paper's own ruling, then the content. */
const Blank = ({ ruling, className, style, children }: { ruling?: string; className?: string; style?: CSSProperties; children?: ReactNode }) => (
  <span
    {...(ruling && RULING[ruling] ? { 'data-ruling': ruling } : {})}
    className={cn('flex min-w-0 flex-1 flex-col', className)}
    style={ruling && RULING[ruling] ? { ...style, backgroundImage: RULING[ruling], backgroundSize: ruling === 'dotted' ? '22px 22px' : undefined } : style}
  >{children}</span>
)

export const Count = ({ doc }: { doc: Doc }) => (
  <span className="shrink-0 font-mono tabular-nums"><span>{doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}</span> · {shortDate(doc.updatedAt)}</span>
)

/** Show scan: sits above the card link and beside More; it never opens the document. */
export function ScanButton({ doc, onShowScan }: { doc: Doc; onShowScan: (doc: Doc) => void }) {
  return (
    <Button
      variant="ghost" size="icon" title="Show scan" aria-label={`Show scan of ${doc.title || 'Untitled'}`}
      className="size-11 rounded-[6px] bg-card/95"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onShowScan(doc) }}
    >
      <ScanIcon className="size-5" aria-hidden />
    </Button>
  )
}

function Meta({ doc, title, pad }: { doc: Doc; title: ReactNode; pad?: string }) {
  return (
    <span className={cn('mt-3 block shrink-0', pad)}>
      <span className="block truncate font-page text-[1.0625rem] leading-tight font-medium text-foreground">{title}</span>
      <span className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-[0.75rem] text-muted-foreground">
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

export default function DocCard({ doc, sample = false, below, loadThumb, scope, actions, onShowScan }: {
  doc: Doc
  sample?: boolean
  onShowScan?: (doc: Doc) => void
  actions?: ReactNode
  below?: ReactNode
  loadThumb?: (doc: Doc) => Promise<string | null>
  scope?: string
}) {
  const shape = cardShape(doc)
  const gift = shape === 'gift_card'
  const sticky = shape === 'sticky_note'
  const { ref, src } = useThumb(doc, !gift && !sample, loadThumb, scope)
  const title = gift ? hideDigits(doc.title) : doc.title
  const shown: ReactNode = title || (doc.pageCount > 0 && doc.titleSource === null ? <span className="text-muted-foreground">Filing…</span> : 'Untitled')
  const f = doc.fields ?? {}
  const text = doc.searchText
  const ruling = doc.paper?.ruling
  const tint = doc.paper?.color && PAPER_TINT[doc.paper.color]
  const light = useCursorLight<HTMLDivElement>()
  const tilt = useProximityTilt<HTMLDivElement>(TILT[shape])
  const fill = tint ? { backgroundColor: tint } : undefined
  const scan = onShowScan && !sample && !gift ? onShowScan : undefined
  const cluster = !sample && (!!actions || !!scan)
  const footerMenu = cluster && shape !== 'ticket_or_pass' && !gift
  const pad = footerMenu ? (actions && scan ? 'pr-24' : 'pr-12') : undefined // room for one or two 44px buttons

  let face: ReactNode
  if (shape === 'ticket_or_pass') {
    // landscape, like TicketCard: two columns at the row height, the photo letterboxed, the stub on the right
    face = (
      <span className="flex min-h-0 flex-1 overflow-hidden">
        <span className={cn('flex min-w-0 flex-1 gap-4 p-3 max-sm:flex-col max-sm:gap-2', cluster && 'max-sm:pt-12 max-sm:pointer-coarse:pt-14')}>
          <span ref={ref} className="flex min-h-0 min-w-0 flex-[1.4] items-center max-sm:justify-center">
            {src ? <img src={src} alt="" loading="lazy" decoding="async" className={MAT} /> : <img src={mark} alt="" className="size-10 opacity-70" />}
          </span>
          <span className={cn('flex min-w-0 flex-1 flex-col justify-center gap-1 max-sm:flex-none', cluster && 'sm:pt-11 sm:pointer-coarse:pt-13')}>
            <span className="block text-[0.75rem] text-muted-foreground">{TYPE_LABEL[shape]}</span>
            <span className="line-clamp-2 block font-page text-[1.125rem] leading-tight font-bold text-foreground sm:text-[1.375rem]">{f.Event || shown}</span>
            <span className="block truncate font-mono text-[0.8125rem] leading-tight text-primary">{[f.Time, f.Seat && `Seat ${f.Seat}`].filter(Boolean).join(' · ')}</span>
            <span className="text-[0.75rem] text-muted-foreground"><Count doc={doc} /></span>
          </span>
        </span>
        <span aria-hidden className={cn(STUB, 'relative flex shrink-0 items-center justify-center border-l-2 border-dashed border-border bg-secondary/60 p-2 text-center')}>
          <span className="absolute -top-2.5 -left-2.5 size-5 rounded-full bg-background" />
          <span className="absolute -bottom-2.5 -left-2.5 size-5 rounded-full bg-background" />
          <span data-stub-date className="font-mono text-[1rem] leading-tight font-semibold tabular-nums text-foreground sm:text-[1.125rem]">{stubDate(f.Date, doc.updatedAt)}</span>
        </span>
      </span>
    )
  } else if (gift) {
    face = (
      <span className="flex flex-1 flex-col justify-between rounded-lg bg-muted p-4">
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
        <span ref={ref} className="flex min-h-0 flex-1 flex-col border-b-2 border-dashed border-border pb-3">
          {src ? <Pic src={src} className={FRAME} style={fill} /> : (
            <Blank ruling={ruling} className={cn(FRAME, 'gap-3 p-3')} style={fill}>
              <span className="h-1.5 w-1/2 self-center rounded-full bg-border" />
              {['w-full', 'w-5/6', 'w-full', 'w-2/3', 'w-full', 'w-3/4'].map((w, i) => <span key={i} className={cn('h-1.5 rounded-full bg-border', w)} />)}
              <span className="mt-auto h-2 w-2/5 self-end rounded-full bg-muted-foreground/60" />
            </Blank>
          )}
        </span>
        <span className={cn('mt-4 block shrink-0', pad)}>
          <span className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 truncate font-page text-[1.0625rem] leading-tight font-medium text-foreground">{f.Store || shown}</span>
            {f.Total && <span className="shrink-0 font-mono text-[0.9375rem] font-medium tabular-nums">{f.Total}</span>}
          </span>
          <span className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-[0.75rem] text-muted-foreground">
            <span>{TYPE_LABEL[shape]}</span>
            <Count doc={doc} />
          </span>
        </span>
      </>
    )
  } else if (sticky) {
    // the note itself: a square, no mat or frame, only a faint edge; the photo fills it (a sliver of the note's own margin may crop)
    face = (
      <>
        <span ref={ref} data-note-square style={fill} className={cn('relative flex aspect-square w-full shrink-0 flex-col overflow-hidden rounded-[6px] border border-foreground/10', !tint && 'bg-accent')}>
          {src ? <img src={src} alt="" loading="lazy" decoding="async" className="block size-full object-cover" /> : (
            <Blank ruling={ruling} className="p-3">
              {text ? <span className="line-clamp-5 font-page text-[0.9375rem] leading-snug font-medium">{clip(text, 140)}</span> : <Bars widths={['w-4/5', 'w-full', 'w-3/5']} />}
            </Blank>
          )}
        </span>
        <Meta doc={doc} title={shown} />
      </>
    )
  } else {
    face = (
      <>
        <span ref={ref} style={fill} className={cn(FRAME, 'flex min-h-0 min-w-0 flex-col overflow-hidden', shape === 'homework' && 'border-l-8 border-l-muted sm:border-l-[14px]', 'flex-1')}>
          {src ? <Pic src={src} /> : (
            <Blank ruling={ruling} className="gap-2 p-3">
              <Bars widths={['w-3/5']} />
              {text && <span className="line-clamp-6 font-page text-[0.8125rem] leading-snug text-muted-foreground">{clip(text, 200)}</span>}
            </Blank>
          )}
        </span>
        <Meta doc={doc} title={shown} pad={pad} />
      </>
    )
  }

  // A sticky note has no mat: the square plus its title fills the row height, so its side is the row height less the title block,
  // and it sits at the cell's left with the Show scan / More cluster in the free strip on its right.
  const body = sticky
    ? cn('relative isolate flex w-[min(100%,calc(var(--card-h)-4rem))] flex-col justify-between overflow-hidden rounded-[6px]', CARD_H)
    : cn('relative isolate flex flex-col overflow-hidden rounded-[6px] border border-input/60 bg-card', shape === 'ticket_or_pass' ? 'p-0' : 'p-2.5', CARD_H)
  return (
    <div data-shape={shape} className={cn('relative isolate flex min-w-0 flex-col',((below && !sticky) || shape === 'ticket_or_pass') && 'sm:col-span-2 lg:col-span-2')}>
      <motion.div
        ref={(n) => { light.current = n; tilt.ref(n) }}
        style={{ rotateX: tilt.rotateX, rotateY: tilt.rotateY, transformPerspective: 800 }}
        className="relative isolate"
      >
        {sample ? (
          <div className={cn(body, 'select-none')}>
            {face}
            <span className="absolute top-3 right-3 z-20 rounded-[6px] bg-background px-2 py-0.5 text-[0.6875rem] text-muted-foreground">Sample</span>
            <Light />
          </div>
        ) : (
          <Link
            to={`/docs/${doc.id}`}
            aria-label={`Open ${title || 'Untitled'}`}
            className={cn(body, 'outline-none transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-safe:pointer-fine:hover:-translate-y-0.5 motion-safe:pointer-fine:focus-visible:-translate-y-0.5 pointer-coarse:min-h-11')}
          >
            {face}
            <Light />
          </Link>
        )}
        {shape === 'ticket_or_pass' && !sample && <div className={cn(STUB, 'absolute right-0 bottom-1 z-20 flex justify-center')}><CalendarButton doc={doc} variant="icon" /></div>}
        {/* one row of 44px buttons; in the footer its bottom matches the title block's, so both centre on the same line */}
        {cluster && <div className={cn('absolute right-1 z-20 flex items-center gap-1', shape === 'ticket_or_pass' ? 'top-2 right-[calc(min(24%,200px)+0.5rem)]' : footerMenu ? (sticky ? 'bottom-0' : 'bottom-2.5') : 'top-1 flex-col items-end')}>{scan && <ScanButton doc={doc} onShowScan={scan} />}{actions}</div>}
      </motion.div>
      {below && <div className="mt-4">{below}</div>}
    </div>
  )
}
