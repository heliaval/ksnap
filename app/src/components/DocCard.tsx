import { Link } from 'react-router'
import type { CSSProperties, ReactNode } from 'react'
import { motion } from 'motion/react'
import mark from '@/assets/brand/ksnap-mark.svg'
import { detectedType, maskDigits, TYPE_LABEL } from '@/lib/doctype'
import { shortDate, stubDate } from '@/components/DocRow'
import { useThumb } from '@/lib/useThumb'
import { useCursorLight } from '@/lib/useCursorLight'
import { useProximityTilt } from '@/lib/useProximityTilt'
import { PAPER_TINT } from '@/lib/paper'
import { cn } from '@/lib/utils'
import type { Doc, DocType } from '@/lib/types'

export const cardShape = (doc: Doc): DocType => doc.docTypeUser ?? doc.docType ?? detectedType([], doc.subject)

const hideDigits = (t: string) => maskDigits(t).replace(/\d{4,}/g, '••••') // a gift card shows no run of digits at all
const clip = (t: string | undefined, n: number) => (t ?? '').slice(0, n)

/** Grid span per type. Aspect ratios sit on the card, so a picture arriving late never moves the grid. */
const SPAN: Partial<Record<DocType, string>> = {
  receipt: 'sm:row-span-2',
}
const SIZE: Record<DocType, string> = {
  ticket_or_pass: 'aspect-[2.2/1]',
  receipt: 'aspect-[3/5] sm:aspect-auto sm:h-full sm:min-h-[24rem]',
  sticky_note: 'aspect-square',
  gift_card: 'aspect-[1.586/1]',
  homework: 'aspect-[3/4]',
  other: 'aspect-[3/4]',
}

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

const Count = ({ doc }: { doc: Doc }) => (
  <span className="shrink-0 font-mono tabular-nums"><span>{doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}</span> · {shortDate(doc.updatedAt)}</span>
)

function Meta({ doc, title, menu }: { doc: Doc; title: ReactNode; menu: boolean }) {
  return (
    <span className={cn('mt-3 block shrink-0', menu && 'pr-10')}>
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

export default function DocCard({ doc, sample = false, below, loadThumb, scope, actions }: {
  doc: Doc
  sample?: boolean
  actions?: ReactNode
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
  const ruling = doc.paper?.ruling
  const tint = doc.paper?.color && PAPER_TINT[doc.paper.color]
  const light = useCursorLight<HTMLDivElement>()
  const tilt = useProximityTilt<HTMLDivElement>(TILT[shape])
  const fill = tint ? { backgroundColor: tint } : undefined
  const footerMenu = !!actions && !sample && shape !== 'ticket_or_pass' && !gift

  let face: ReactNode
  if (shape === 'ticket_or_pass') {
    face = (
      <span className="flex min-h-0 flex-1 overflow-hidden">
        <span ref={ref} className="flex w-[38%] shrink-0 items-center justify-center p-3">
          {src ? <Pic src={src} /> : <img src={mark} alt="" className="size-10 opacity-70" />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
          <span className="min-w-0">
            <span className="block text-[0.75rem] text-muted-foreground">{TYPE_LABEL[shape]}</span>
            <span className="mt-1 line-clamp-2 block font-page text-[1.125rem] leading-tight font-bold text-foreground sm:text-[1.375rem]">{f.Event || shown}</span>
            <span className="mt-1.5 block truncate font-mono text-[0.8125rem] text-primary">{[f.Time, f.Seat && `Seat ${f.Seat}`].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="text-[0.75rem] text-muted-foreground"><Count doc={doc} /></span>
        </span>
        <span aria-hidden className="relative flex w-[22%] shrink-0 items-center justify-center border-l-2 border-dashed border-border bg-secondary/60 p-2 text-center">
          <span className="absolute -top-2.5 -left-2.5 size-5 rounded-full bg-background" />
          <span className="absolute -bottom-2.5 -left-2.5 size-5 rounded-full bg-background" />
          <span className="font-mono text-[1rem] leading-tight font-semibold tabular-nums text-foreground sm:text-[1.125rem]">{stubDate(f.Date, doc.updatedAt)}</span>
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
        <span className={cn('mt-4 block shrink-0', footerMenu && 'pr-10')}>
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
  } else if (shape === 'sticky_note') {
    face = (
      <>
        <span ref={ref} style={fill} className={cn(FRAME, 'relative flex min-h-0 flex-1 flex-col overflow-hidden')}>
          {src ? <Pic src={src} /> : (
            <Blank ruling={ruling} className="p-2">
              {text ? <span className="line-clamp-5 font-page text-[0.9375rem] leading-snug font-medium">{clip(text, 140)}</span> : <Bars widths={['w-4/5', 'w-full', 'w-3/5']} />}
            </Blank>
          )}
        </span>
        <Meta doc={doc} title={shown} menu={footerMenu} />
      </>
    )
  } else {
    face = (
      <>
        <span ref={ref} style={fill} className={cn(FRAME, 'flex min-h-0 min-w-0 flex-col overflow-hidden', shape === 'homework' && 'border-l-8 border-l-muted sm:border-l-[14px]', !src && 'flex-1')}>
          {src ? <Pic src={src} className="h-auto max-h-[26rem]" /> : (
            <Blank ruling={ruling} className="gap-2 p-3">
              <Bars widths={['w-3/5']} />
              {text && <span className="line-clamp-6 font-page text-[0.8125rem] leading-snug text-muted-foreground">{clip(text, 200)}</span>}
            </Blank>
          )}
        </span>
        <Meta doc={doc} title={shown} menu={footerMenu} />
      </>
    )
  }

  const fittedSheet = src && (shape === 'homework' || shape === 'other')
  const body = cn('relative isolate flex flex-col overflow-hidden rounded-[6px] border border-input/60 bg-card', shape === 'ticket_or_pass' ? 'p-0' : 'p-2.5', !fittedSheet && (below && ['homework', 'other', 'sticky_note'].includes(shape) ? 'aspect-[3/4] sm:aspect-[8/5]' : SIZE[shape]))
  // the sheet underneath: white paper, a 1px rule, 5px up and right of the front sheet
  const edge = 'before:pointer-events-none before:absolute before:inset-0 before:translate-x-[5px] before:-translate-y-[5px] before:rounded-[6px] before:border before:border-input/40 before:bg-card before:content-[""]'
  return (
    <div data-shape={shape} className={cn('relative flex min-w-0 flex-col', SPAN[shape], below && 'sm:col-span-2 lg:col-span-2')}>
      <motion.div
        ref={(n) => { light.current = n; tilt.ref(n) }}
        style={{ rotateX: tilt.rotateX, rotateY: tilt.rotateY, transformPerspective: 800 }}
        className={cn('relative isolate', shape === 'receipt' && 'sm:flex-1 [&>*]:sm:h-full', edge)}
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
        {!sample && actions && <div className={cn('absolute right-1 z-20', footerMenu ? 'bottom-1' : 'top-1')}>{actions}</div>}
      </motion.div>
      {below && <div className="mt-4">{below}</div>}
    </div>
  )
}
