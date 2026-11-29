import { useEffect, useId, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { FIELD_KEYS, questionsAnswered } from '@/lib/doctype'
import { groupByLabel, stickyPages } from '@/lib/lines'
import type { Doc, DocType, Page } from '@/lib/types'
import { cn } from '@/lib/utils'
import { LineBody } from './LineView'
import TagList from './TagList'

/** One photo is one note: the page's lines on a square accent card, label groups divided by a hairline. */
export function StickyNote({ page }: { page: Page }) {
  return (
    <section aria-label="Sticky note" className="aspect-square w-full max-w-[22rem] rounded-[6px] border border-border bg-accent p-6 break-inside-avoid">
      {groupByLabel(page.lines).map((g, i) => (
        <div key={i} className={cn('space-y-1', i > 0 && 'mt-3 border-t border-border pt-3')}>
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
export function FieldList({ keys, fields, onSave, className }: { keys: string[]; fields?: Record<string, string>; onSave?: (next: Record<string, string>) => void; className?: string }) {
  const id = useId()
  const [vals, setVals] = useState<Record<string, string>>(fields ?? {})
  const dirty = useRef(false)
  useEffect(() => { if (!dirty.current) setVals(fields ?? {}) }, [fields])
  const save = () => {
    dirty.current = false
    const next = Object.fromEntries(keys.map((k) => [k, (vals[k] ?? '').trim()]).filter(([, v]) => v))
    if (keys.some((k) => (next[k] ?? '') !== (fields?.[k] ?? ''))) onSave?.(next)
  }
  return (
    <div className={className}>
      {keys.map((k) => (
        <div key={k} className="min-w-0">
          <label htmlFor={`${id}-${k}`} className="block text-[0.8125rem] text-muted-foreground">{k}</label>
          <Input
            id={`${id}-${k}`}
            value={vals[k] ?? ''}
            placeholder="Not found"
            onChange={(e) => { dirty.current = true; setVals((v) => ({ ...v, [k]: e.target.value })) }}
            onBlur={save}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
            className={cn('h-11 border-input px-1 text-base md:h-8 md:border-transparent md:text-[0.9375rem] md:hover:border-input', MONO_FIELDS.has(k) && 'font-mono tabular-nums')}
          />
        </div>
      ))}
    </div>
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

/** The view for the document's type, shown between the title block and the pages. Other types show nothing yet. */
export default function TypeView({ type, doc, pages, onFields }: { type: DocType; doc: Doc; pages: Page[]; onFields?: (f: Record<string, string>) => void }) {
  if (type === 'homework') return <div className="mb-2"><HomeworkStrip doc={doc} pages={pages} onFields={onFields} /></div>
  const notes = type === 'sticky_note' ? stickyPages(pages) : []
  if (notes.length === 0) return null
  return (
    <div className="mb-2">
      <div className="flex flex-wrap gap-4">{notes.map((p) => <StickyNote key={p.id} page={p} />)}</div>
      <TagList tags={doc.tags} className="mt-3" />
    </div>
  )
}
