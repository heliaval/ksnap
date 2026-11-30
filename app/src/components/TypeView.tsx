import { useEffect, useId, useRef, useState } from 'react'
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cropRect, cropToDataUrl, frameAspect } from '@/lib/crop'
import { cleanFields, FIELD_KEYS, maskDigits, itemsText, questionsAnswered, TYPE_LABEL } from '@/lib/doctype'
import { groupByLabel, stickyPages } from '@/lib/lines'
import { parseQuad, straightenToDataUrl, warpSize } from '@/lib/quad'
import type { Box, Doc, DocType, Line, Page, Quad } from '@/lib/types'
import { cn } from '@/lib/utils'
import { LineBody } from './LineView'
import { Photo } from './PageBlock'
import TagList from './TagList'

/** One photo is one note: the page's lines on a square accent card, label groups divided by a hairline. */
export function StickyNote({ page }: { page: Page }) {
  return (
    <section aria-label="Sticky note" className="aspect-square w-full max-w-[22rem] rounded-[6px] border border-border bg-accent p-6 break-inside-avoid">
      {groupByLabel(page.lines).map((g, i) => (
        <div key={i} className={cn('space-y-1 overflow-x-auto wrap-anywhere', i > 0 && 'mt-3 border-t border-border pt-3')}>
          {g.lines.map((l, j) => (
            <p key={j} className={cn('font-page text-[1.125rem] leading-[1.6]', l.kind === 'printed' ? 'font-normal text-muted-foreground' : 'font-medium text-foreground')}>
              <LineBody text={l.text} />
            </p>
          ))}
        </div>
      ))}
    </section>
  )
}

const MONO_FIELDS = new Set(['Total', 'Balance', 'Date', 'Time', 'Seat'])

/** One editable value per key, label over value. Typed text is never replaced by a live update; blur or Enter saves the whole map. */
export function FieldList({ keys, fields, onSave, masked, clean, className, placeholder = 'Not found' }: { keys: string[]; fields?: Record<string, string>; onSave?: (next: Record<string, string>) => void; masked?: boolean; clean?: (f: Record<string, string>) => Record<string, string>; className?: string; placeholder?: string }) {
  const id = useId()
  const [vals, setVals] = useState<Record<string, string>>(fields ?? {})
  const dirty = useRef(false)
  useEffect(() => { if (!dirty.current) setVals(fields ?? {}) }, [fields])
  const save = () => {
    if (!dirty.current) return // nothing typed: leave the stored fields alone
    dirty.current = false
    const typed = Object.fromEntries(keys.map((k) => [k, (vals[k] ?? '').trim()]).filter(([, v]) => v))
    const next = clean ? clean(typed) : typed
    setVals((v) => ({ ...v, ...Object.fromEntries(keys.map((k) => [k, next[k] ?? ''])) })) // show what is kept, not what was typed
    if (keys.some((k) => (next[k] ?? '') !== (fields?.[k] ?? ''))) onSave?.(next)
  }
  return (
    <div className={className}>
      {keys.map((k) => {
        const raw = vals[k] ?? ''
        const shown = masked ? maskDigits(raw) : raw
        return (
        <div key={k} className="min-w-0">
          <label htmlFor={`${id}-${k}`} className="block text-[0.8125rem] text-muted-foreground">{k}</label>
          <Input
            id={`${id}-${k}`}
            value={shown}
            readOnly={shown !== raw} // a masked value is never typed over or saved as bullets
            placeholder={placeholder}
            onChange={(e) => { dirty.current = true; setVals((v) => ({ ...v, [k]: e.target.value })) }}
            onBlur={save}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
            className={cn('h-11 border-input px-1 text-base md:h-8 md:border-transparent md:text-[0.9375rem] md:hover:border-input pointer-coarse:min-h-11', MONO_FIELDS.has(k) && 'font-mono tabular-nums')}
          />
        </div>
        )
      })}
    </div>
  )
}

const tableSeparator = /\s\|\s/
const receiptHeader = /^(item|description|product|qty|quantity|price|amount|cost)$/i

function ParsedLine({ line, masked }: { line: Line; masked: boolean }) {
  return (
    <p className={cn('overflow-x-auto wrap-anywhere font-page text-lg leading-relaxed', line.kind === 'handwritten' && 'font-medium', line.kind === 'printed' && 'text-muted-foreground')}>
      <LineBody text={masked ? maskDigits(line.text) : line.text} />
    </p>
  )
}

function ReceiptLines({ lines }: { lines: Line[] }) {
  const blocks = groupByLabel(lines.map((line) => ({ ...line, label: tableSeparator.test(line.text) ? 'table' : '' })))
  return blocks.map((block, i) => {
    if (!block.label) return <div key={i} className="space-y-2">{block.lines.map((line, j) => <ParsedLine key={j} line={line} masked={false} />)}</div>
    const [first, ...rest] = block.lines.map((line) => line.text.split(tableSeparator).map((cell) => cell.trim()))
    const hasHeader = first.every((cell) => receiptHeader.test(cell))
    return (
      <div key={i} className="overflow-x-auto">
        <table aria-label="Receipt items" className="w-full border-y border-border font-page text-base">
          {hasHeader && <thead><tr>{first.map((cell, j) => <th key={j} scope="col" className={cn('py-2 pr-3 font-medium', j === 0 ? 'text-left' : 'text-right')}><LineBody text={cell} /></th>)}</tr></thead>}
          <tbody>
            {(hasHeader ? rest : [first, ...rest]).map((row, j) => (
              <tr key={j} className="border-t border-border/60">
                {row.map((cell, k) => <td key={k} className={cn('py-2 pr-3 align-top wrap-anywhere', k > 0 && 'text-right font-mono text-sm tabular-nums')}><LineBody text={cell} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  })
}

function homeworkGroups(lines: Line[]) {
  let label = ''
  return groupByLabel(lines.map((line) => {
    label = line.label || label
    return { ...line, label }
  }))
}

/** Read-only rendering of the saved transcription. Source corrections stay in Pages. */
export function ParsedDocument({ type, doc, pages, masked }: { type: DocType; doc: Doc; pages: Page[]; masked: boolean }) {
  const finished = pages.filter((page) => page.status === 'done').sort((a, b) => a.index - b.index)
  const field = (key: string) => {
    const value = doc.fields?.[key]?.trim()
    return value && masked ? maskDigits(value) : value
  }
  const store = field('Store')
  const date = field('Date')
  const total = field('Total')
  const firstLine = finished[0]?.lines[0]
  const merchantInHeading = type === 'receipt' && store && firstLine?.text.trim() === store
  const fields = (keys: string[]) => keys.filter((key) => field(key)).map((key) => (
    <div key={key} className="min-w-0 wrap-anywhere">
      <dt className="text-sm text-muted-foreground">{key}</dt>
      <dd className={cn('font-page text-lg', MONO_FIELDS.has(key) && 'font-mono tabular-nums')}>{field(key)}</dd>
    </div>
  ))
  const body = finished.map((page, index) => (
    <div key={page.id} className="min-w-0 space-y-4">
      {type === 'receipt' ? <ReceiptLines lines={merchantInHeading && index === 0 ? page.lines.slice(1) : page.lines} /> : (type === 'homework' ? homeworkGroups(page.lines) : [{ label: '', lines: page.lines }]).map(({ label, lines }, i) => {
        if (!lines.length) return null
        const firstWord = lines[0].text.trimStart().split(/[\s.)]+/, 1)[0]
        return (
          <div key={i} className="space-y-1.5">
            {/^[\d]+[\da-z.)-]*$/i.test(label) && firstWord !== label.replace(/[.)]$/, '') && <h2 className="font-mono text-sm text-muted-foreground">{label}</h2>}
            {lines.map((line, j) => <ParsedLine key={j} line={line} masked={masked} />)}
          </div>
        )
      })}
    </div>
  ))
  const hasText = finished.some((page) => page.lines.length > 0)
  const ticket = type === 'ticket_or_pass'
  const gift = type === 'gift_card'
  const heading = field(ticket ? 'Event' : 'Store') ?? (masked ? maskDigits(doc.title) : doc.title)
  return (
    <section aria-label={type === 'other' ? 'Transcription' : type === 'sticky_note' ? 'Sticky notes' : TYPE_LABEL[type]} className="min-w-0 space-y-6">
      {type === 'homework' && (field('Subject') || field('Assignment')) && (
        <p className="wrap-anywhere font-page text-xl">{[field('Subject'), field('Assignment')].filter(Boolean).join(' · ')}</p>
      )}
      {(gift || ticket) && (
        <div className={cn('max-w-2xl overflow-hidden rounded-md border border-border', ticket ? 'bg-card' : 'bg-accent')}>
          <h2 className="wrap-anywhere px-5 pt-5 pb-4 font-page text-2xl font-medium">{heading}</h2>
          {FIELD_KEYS[type].slice(1).some(field) && (
            <dl className={cn('flex flex-wrap gap-x-6 gap-y-3 px-5 py-4', ticket && 'border-t border-dashed border-border bg-muted/30')}>
              {fields(FIELD_KEYS[type].slice(1))}
            </dl>
          )}
        </div>
      )}
      {type === 'receipt' && (store || date) && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2 border-b border-border pb-3">
          {store && <h2 className="wrap-anywhere font-page text-2xl font-medium">{store}</h2>}
          {date && <p className="wrap-anywhere font-mono text-sm text-muted-foreground">{date}</p>}
        </div>
      )}
      {type === 'sticky_note' ? <div className="flex flex-wrap gap-4">{stickyPages(finished).map((page) => <StickyNote key={page.id} page={page} />)}</div> : body}
      {type === 'receipt' && total && <dl className="border-t border-border pt-3">{fields(['Total'])}</dl>}
      {!hasText && <p className="text-muted-foreground">No text was read.</p>}
    </section>
  )
}

/** A hairline-ruled strip above the typeset page: subject, assignment, and the computed count. */
function HomeworkStrip({ doc, pages, onFields }: { doc: Doc; pages: Page[]; onFields?: (f: Record<string, string>) => void }) {
  const { answered, total } = questionsAnswered(pages)
  return (
    <section aria-label="Homework header" className="grid gap-x-8 gap-y-3 border-y border-border py-3 sm:grid-cols-[1fr_1fr_auto]">
      <FieldList keys={FIELD_KEYS.homework} fields={doc.fields} onSave={onFields} className="contents" />
      <div>
        <div className="text-[0.8125rem] text-muted-foreground">Questions answered</div>
        <div className="flex h-11 items-center px-1 text-[0.9375rem] md:h-8">
          {total > 0 ? <span className="font-mono tabular-nums">{answered} of {total}</span> : <span className="text-muted-foreground">None yet</span>}
        </div>
      </div>
    </section>
  )
}

const SCAN_ALT: Partial<Record<DocType, string>> = { gift_card: 'Photo of the gift card', ticket_or_pass: 'Photo of the pass or ticket', receipt: 'Photo of the receipt' }
const isScan = (t: DocType) => t === 'gift_card' || t === 'ticket_or_pass' || t === 'receipt'

/** The first page's photo straightened along the item's outline (or cropped to its box) and drawn at the item's shape. Shows the full photo until it is ready, and when there is neither. */
export function ScanFrame({ type, photo, box, quad, blurred }: { type: DocType; photo?: string; box?: Box | null; quad?: Quad | null; blurred?: boolean }) {
  const [done, setCrop] = useState<{ key: string; src: string; aspect: number } | null>(null)
  const boxKey = box?.join(',')
  const key = `${type}|${photo}|${boxKey}|${quad?.join(',')}`
  useEffect(() => {
    if (!photo) return
    let alive = true
    const img = new Image()
    img.onload = () => {
      const crop = () => {
        const r = cropRect(box, img.naturalWidth, img.naturalHeight)
        if (!r) return
        const aspect = frameAspect(type, r)
        cropToDataUrl(photo, r, aspect).then((src) => alive && setCrop({ key, src, aspect }), () => {})
      }
      const q = parseQuad(quad)
      const size = q && warpSize(q, img.naturalWidth, img.naturalHeight)
      if (!q || !size) return crop()
      straightenToDataUrl(photo, q).then((src) => alive && setCrop({ key, src, aspect: frameAspect(type, { x: 0, y: 0, w: size.w, h: size.h }) }), crop)
    }
    img.src = photo
    return () => { alive = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps -- box is read through its key
  const crop = done?.key === key ? done : null // a crop of an older photo or box is not shown
  const alt = SCAN_ALT[type] ?? 'Photo'
  if (!photo) return <Photo alt={alt} />
  return (
    <figure
      className={cn('w-full overflow-hidden rounded-[6px] border border-border', !crop && 'max-w-sm')}
      // 28rem tall at most (32rem for a receipt), so a portrait crop does not fill the screen
      style={crop ? { aspectRatio: crop.aspect, maxWidth: `${(type === 'receipt' ? 32 : 28) * crop.aspect}rem` } : undefined}
    >
      <img src={crop?.src ?? photo} alt={alt} draggable={blurred ? false : undefined} aria-hidden={blurred || undefined} className={cn(crop ? 'size-full object-fill' : 'w-full', blurred && 'blur-md select-none pointer-events-none')} />
    </figure>
  )
}

/** The scanned shape: the cropped image about 7/12 and the type's fields 5/12 on a laptop, stacked on a phone. A gift card stays blurred and masked until Show. */
export function ScanCard({ type, pages, photos, doc, revealed, onReveal, onFields }: { type: DocType; pages: Page[]; photos?: Record<string, string>; doc: Doc; revealed: boolean; onReveal?: (v: boolean) => void; onFields?: (f: Record<string, string>) => void }) {
  const first = pages.reduce<Page | undefined>((a, p) => (!a || p.index < a.index ? p : a), undefined)
  const hidden = type === 'gift_card' && !revealed
  const receipt = type === 'receipt' // tall image: a narrower column on a laptop
  return (
    <section aria-label="Scanned item" className="grid gap-6 md:grid-cols-12 md:gap-x-10">
      <div className={receipt ? 'md:col-span-4' : 'md:col-span-7'}>
        <ScanFrame type={type} photo={first && photos?.[first.id]} box={first?.box} quad={first?.quad} blurred={hidden} />
        {type === 'gift_card' && onReveal && (
          <Button variant="outline" aria-label={`${revealed ? 'Hide' : 'Show'} gift card details`} onClick={() => onReveal(!revealed)} className="mt-3">
            {revealed ? <EyeSlashIcon data-icon="inline-start" /> : <EyeIcon data-icon="inline-start" />}
            {revealed ? 'Hide' : 'Show'}
          </Button>
        )}
      </div>
      <div className={receipt ? 'md:col-span-8' : 'md:col-span-5'}>
        <FieldList keys={FIELD_KEYS[type]} fields={doc.fields} onSave={onFields} masked={hidden} clean={(f) => cleanFields(type, f)} className="space-y-3" />
        {receipt && (
          <div className="mt-3">
            <div className="text-[0.8125rem] text-muted-foreground">Items</div>
            <div className="flex h-11 items-center px-1 font-mono text-[0.9375rem] tabular-nums md:h-8">{itemsText(pages)}</div>
          </div>
        )}
      </div>
    </section>
  )
}

/** The document can own the gift card reveal state and render its control outside this view. */
export default function TypeView({ type, doc, pages, photos, revealed, onReveal, onFields, showTags = true }: { type: DocType; doc: Doc; pages: Page[]; photos?: Record<string, string>; revealed?: boolean; onReveal?: (v: boolean) => void; onFields?: (f: Record<string, string>) => void; showTags?: boolean }) {
  const [own, setOwn] = useState(false)
  if (type === 'homework') return <div className="mb-2"><HomeworkStrip doc={doc} pages={pages} onFields={onFields} /></div>
  if (isScan(type)) return <div className="mb-2"><ScanCard type={type} pages={pages} photos={photos} doc={doc} revealed={revealed ?? own} onReveal={onReveal ?? (revealed === undefined ? setOwn : undefined)} onFields={onFields} /></div>
  const notes = type === 'sticky_note' ? stickyPages(pages) : []
  if (notes.length === 0) return null
  return (
    <div className="mb-2">
      <div className="flex flex-wrap gap-4">{notes.map((p) => <StickyNote key={p.id} page={p} />)}</div>
      {showTags && <TagList tags={doc.tags} className="mt-3" />}
    </div>
  )
}
