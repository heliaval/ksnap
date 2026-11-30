import type { Doc, DocType, Page } from '@/lib/types'
import { cn } from '@/lib/utils'
import { FIELD_KEYS, shownSubject, itemsText, maskDigits, questionsAnswered } from '@/lib/doctype'
import { LineBody } from './LineView'
import { ScanFrame, StickyNote } from './TypeView'
import { stickyPages } from '@/lib/lines'

function HomeworkPrintStrip({ doc, pages }: { doc: Doc; pages: Page[] }) {
  const { answered, total } = questionsAnswered(pages)
  const cells = [['Subject', doc.fields?.Subject], ['Assignment', doc.fields?.Assignment], ['Questions answered', total ? `${answered} of ${total}` : undefined]]
  return (
    <dl aria-label="Homework header" className="mt-4 grid grid-cols-3 gap-x-6 border-y border-border py-3">
      {cells.map(([k, v]) => (
        <div key={k}>
          <dt className="text-[0.8125rem] text-muted-foreground">{k}</dt>
          <dd className={cn('text-[0.9375rem]', k === 'Questions answered' && 'font-mono tabular-nums')}>{v ?? ''}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Print layout: title, subject, date, lines grouped by label. No photos, no where-it-ran labels. */
export default function PrintView({ type, doc, pages, photos, className }: { type: DocType; doc: Doc; pages: Page[]; photos?: Record<string, string>; className?: string }) {
  const first = pages.reduce<Page | undefined>((a, p) => (!a || p.index < a.index ? p : a), undefined)
  const hide = type === 'gift_card' // a gift card prints blurred and masked, whatever was shown on screen
  const mask = (t: string) => (hide ? maskDigits(t) : t)
  const lines = [...pages].sort((a, b) => a.index - b.index).flatMap((p) => p.lines)
  const groups: { label: string; lines: typeof lines }[] = []
  for (const l of lines) {
    const last = groups[groups.length - 1]
    if (last && (l.label === '' || l.label === last.label)) last.lines.push(l)
    else groups.push({ label: l.label, lines: [l] })
  }
  return (
    <article className={cn('text-foreground', className)}>
      <h1 className="wrap-anywhere font-page text-[1.75rem] font-bold tracking-tight">{mask(doc.title)}</h1>
      <p className="mt-1 text-[0.8125rem] text-muted-foreground">
        {[mask(shownSubject(doc)), doc.updatedAt.toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' })].filter(Boolean).join(', ')}
      </p>
      {type === 'homework' && <HomeworkPrintStrip doc={doc} pages={pages} />}
      {(type === 'gift_card' || type === 'ticket_or_pass' || type === 'receipt') && (
        <section aria-label="Scanned item" className="mt-6 break-inside-avoid">
          <ScanFrame type={type} photo={first && photos?.[first.id]} box={first?.box} quad={first?.quad} blurred={hide} />
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2">
            {FIELD_KEYS[type].map((k) => (
              <div key={k}>
                <dt className="text-[0.8125rem] text-muted-foreground">{k}</dt>
                <dd className="text-[0.9375rem]">{mask(doc.fields?.[k] ?? '')}</dd>
              </div>
            ))}
            {type === 'receipt' && (
              <div>
                <dt className="text-[0.8125rem] text-muted-foreground">Items</dt>
                <dd className="font-mono text-[0.9375rem] tabular-nums">{itemsText(pages)}</dd>
              </div>
            )}
          </dl>
        </section>
      )}
      {type === 'sticky_note' ? (
        <div className="mt-8 flex flex-wrap gap-4">{stickyPages(pages).map((p) => <StickyNote key={p.id} page={p} />)}</div>
      ) : <div className="mt-8 space-y-4">
        {groups.map((g, i) => (
          <section key={i} className="grid grid-cols-[3rem_1fr] gap-x-4">
            <span className="text-right font-mono text-[0.8125rem] text-muted-foreground">{mask(g.label)}</span>
            <div className="space-y-1">
              {g.lines.map((l, j) => (
                <p key={j} className={cn('break-inside-avoid font-page text-[1rem] leading-[1.6]', l.kind === 'printed' ? 'font-normal text-muted-foreground' : 'font-medium text-foreground')}>
                  <LineBody text={mask(l.text)} />
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>}
    </article>
  )
}
