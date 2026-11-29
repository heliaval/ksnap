import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'motion/react'
import { Skeleton } from '@/components/ui/skeleton'
import { maskDigits, TYPE_LABEL } from '@/lib/doctype'
import { coversPage, parseQuad } from '@/lib/quad'
import type { Doc, DocType, Page } from '@/lib/types'
import { useStraightened } from '@/lib/useStraightened'
import { cn } from '@/lib/utils'
import { LineBody } from './LineView'
import { Photo } from './PageBlock'
import TagList from './TagList'
import TypeView from './TypeView'
import WhereLabel from './WhereLabel'

const MAX_LINES = 12

// Paper grain: greyscale fractal noise as a 256px tile. A texture file dropped at src/assets/table-texture.{webp,jpg} replaces it.
const dropped = Object.values(import.meta.glob('/src/assets/table-texture.{webp,jpg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>)[0]
const NOISE = "<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='256' height='256' filter='url(#n)'/></svg>"
const GRAIN = dropped ? `url(${dropped})` : `url("data:image/svg+xml,${encodeURIComponent(NOISE)}")`

type Offset = { x: MotionValue<number>; y: MotionValue<number> }
interface Layers { surface: Offset; sheets: Offset; labels: Offset }

/** Moves opposite the pointer by up to `px` pixels. Translate only. */
function useLayer(x: MotionValue<number>, y: MotionValue<number>, px: number): Offset {
  return { x: useTransform(x, (v) => -v * px), y: useTransform(y, (v) => -v * px) }
}

// Each page sits a little differently: photo and transcript columns (12-col grid), and how far the transcript drops.
const PLACE = [
  { photo: 'col-[1/span_5]', note: 'col-[5/span_7] mt-10', lift: 'translate-y-2' },
  { photo: 'col-[3/span_5]', note: 'col-[7/span_6] mt-16', lift: '-translate-y-1' },
  { photo: 'col-[2/span_5]', note: 'col-[6/span_7] mt-5', lift: 'translate-y-4' },
]

/** A flat card with a 2px solid paper edge offset behind it (a colour block, not a shadow). */
function Sheet({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span aria-hidden className="absolute inset-0 translate-x-0.5 translate-y-0.5 rounded-[6px] bg-border" />
      <div className={cn('relative rounded-[6px] border border-border bg-card', className)}>{children}</div>
    </div>
  )
}

function PhotoSheet({ page, src, masked }: { page: Page; src?: string; masked: boolean }) {
  const straight = useStraightened(page.id, src, ((q) => (q && coversPage(q) ? q : null))(parseQuad(page.quad)))
  return (
    <Sheet className="p-2.5">
      <Photo src={straight ?? src} alt={`Photo of page ${page.index + 1}`} blurred={masked} />
    </Sheet>
  )
}

function Transcript({ page, masked }: { page: Page; masked: boolean }) {
  const shown = page.lines.slice(0, MAX_LINES)
  const more = page.lines.length - shown.length
  return (
    <Sheet className="min-h-40 px-5 py-4">
      {page.status === 'reading' && (
        <div aria-hidden className="space-y-2.5 py-1">
          {['w-5/6', 'w-2/3', 'w-3/4'].map((w) => <Skeleton key={w} className={cn('h-3.5', w)} />)}
        </div>
      )}
      {page.status === 'error' && <p className="text-[0.9375rem] text-destructive">Error</p>}
      {page.status === 'done' &&
        shown.map((l, i) => (
          <div key={i} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2 py-0.5">
            <span className="pt-[0.2rem] text-right font-mono text-[0.75rem] text-muted-foreground">{l.label}</span>
            <p className={cn('line-clamp-2 font-page text-[0.9375rem] leading-[1.55]', l.kind === 'printed' ? 'font-normal text-muted-foreground' : 'font-medium text-foreground')}>
              <LineBody text={masked ? maskDigits(l.text) : l.text} />
            </p>
          </div>
        ))}
      {more > 0 && <p className="mt-2 border-t border-border pt-2 font-mono text-[0.8125rem] text-muted-foreground">+{more} more {more === 1 ? 'line' : 'lines'}</p>}
    </Sheet>
  )
}

function PageSpread({ page, i, photo, masked, layers, onOpen }: { page: Page; i: number; photo?: string; masked: boolean; layers: Layers; onOpen: (id?: string) => void }) {
  const at = PLACE[i % PLACE.length]
  const n = page.index + 1
  const lift = 'transition-transform duration-150 motion-reduce:transition-none group-hover/pg:-translate-y-1 group-focus-visible/pg:-translate-y-1'
  const ring = 'rounded-[6px] group-focus-visible/pg:outline-2 group-focus-visible/pg:outline-offset-4 group-focus-visible/pg:outline-ring'
  return (
    <button
      type="button"
      aria-label={`Page ${n}, open in Concise view`}
      onClick={() => onOpen(page.id)}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onOpen(page.id) } }}
      className="group/pg pointer-events-none relative z-0 mt-16 grid w-full grid-cols-12 text-left outline-none first:mt-0 hover:z-30 focus-visible:z-30 [&>*]:pointer-events-auto [&>*]:cursor-pointer"
    >
      <div className={cn('relative row-start-1', at.photo, at.lift, lift, ring)}>
        <div className="relative ml-auto max-w-[20rem]">
          <motion.div style={layers.sheets}><PhotoSheet page={page} src={photo} masked={masked} /></motion.div>
          <motion.span style={layers.labels} className="absolute -top-3 left-3 rounded-[6px] border border-border bg-muted px-1.5 py-0.5 font-mono text-[0.8125rem] leading-4 text-foreground">Page {n}</motion.span>
        </div>
      </div>
      <div className={cn('relative row-start-1 z-10', at.note, lift, ring)}>
        <motion.div style={layers.sheets}><Transcript page={page} masked={masked} /></motion.div>
        {page.status === 'done' && <motion.span style={layers.labels} className="absolute -top-3 right-4"><WhereLabel where="cloud">Read in cloud</WhereLabel></motion.span>}
        {page.status === 'reading' && <motion.span style={layers.labels} className="absolute -top-3 right-4 rounded-[6px] bg-secondary px-1.5 py-0.5 text-[0.8125rem] leading-4 font-medium text-secondary-foreground">Reading</motion.span>}
      </div>
    </button>
  )
}

/** The whole document laid out on a tabletop: a paper label, the type card, and every page as a photo sheet with its transcript sheet overlapping. Read-only; each item opens Concise view. */
export default function TableView({ doc, pages, photos, type, masked, onOpen }: { doc: Doc; pages: Page[]; photos: Record<string, string>; type: DocType; masked: boolean; onOpen: (pageId?: string) => void }) {
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 120, damping: 20 })
  const sy = useSpring(my, { stiffness: 120, damping: 20 })
  const layers: Layers = { surface: useLayer(sx, sy, 4), sheets: useLayer(sx, sy, 10), labels: useLayer(sx, sy, 16) }
  const top = { onClick: () => onOpen(), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); onOpen() } } }
  return (
    <div
      data-print="hide"
      onPointerMove={(e) => { mx.set((e.clientX / window.innerWidth - 0.5) * 2); my.set((e.clientY / window.innerHeight - 0.5) * 2) }}
      onPointerLeave={() => { mx.set(0); my.set(0) }}
      className="relative isolate overflow-hidden bg-background print:hidden"
    >
      <motion.div aria-hidden style={{ ...layers.surface, backgroundImage: GRAIN, backgroundSize: dropped ? 'cover' : '256px 256px' }} className="pointer-events-none absolute -inset-4 -z-10 opacity-10 mix-blend-multiply" />
      <div className="mx-auto max-w-6xl px-6 pt-12 pb-28">
        <div className="grid grid-cols-12 items-start gap-y-8">
          <button type="button" aria-label={`${doc.title}, open in Concise view`} {...top} className="group/pg relative col-[1/span_5] translate-y-3 cursor-pointer rounded-[6px] text-left outline-none hover:z-30 focus-visible:z-30 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <motion.div style={layers.labels} className="transition-transform duration-150 motion-reduce:transition-none group-hover/pg:-translate-y-1 group-focus-visible/pg:-translate-y-1">
              <Sheet className="p-1.5">
                <div className="rounded-[4px] border border-dashed border-border px-4 py-3">
                  <span className="block font-mono text-[0.75rem] tracking-wide text-muted-foreground uppercase">{TYPE_LABEL[type]}</span>
                  <span className="mt-1 block font-page text-[1.625rem] leading-tight font-bold tracking-tight text-foreground">{doc.title}</span>
                  {doc.subject && <span className="mt-0.5 block text-[0.9375rem] text-muted-foreground">{doc.subject}</span>}
                  {type !== 'sticky_note' && <TagList tags={doc.tags} className="mt-3" />}
                </div>
              </Sheet>
            </motion.div>
          </button>

          <div className="group/pg relative col-[7/span_6] hover:z-30 focus-within:z-30">
            <button type="button" aria-label={`${TYPE_LABEL[type]} card, open in Concise view`} {...top} className="absolute inset-0 z-10 cursor-pointer rounded-[6px] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring" />
            <motion.div style={layers.sheets} className="transition-transform duration-150 motion-reduce:transition-none group-hover/pg:-translate-y-1">
              <Sheet className="p-4">
                <div inert>
                  <TypeView type={type} doc={doc} pages={pages} photos={photos} revealed={!masked} onReveal={() => {}} />
                  {pages.length === 0 && <p className="text-[0.9375rem] text-muted-foreground">No pages yet</p>}
                </div>
              </Sheet>
            </motion.div>
          </div>
        </div>

        <div className="mt-20">
          {pages.map((pg, i) => <PageSpread key={pg.id} page={pg} i={i} photo={photos[pg.id]} masked={masked} layers={layers} onOpen={onOpen} />)}
        </div>
      </div>
    </div>
  )
}
