import type { Doc, DocType, Page } from '@/lib/types'
import { cn } from '@/lib/utils'
import { questionsAnswered } from '@/lib/doctype'
import { LineBody } from './LineView'
import { StickyNote } from './TypeView'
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
export default function PrintView({ type, doc, pages, className }: { type: DocType; doc: Doc; pages: Page[]; className?: string }) {
  const lines = pages.flatMap((p) => p.lines)
  const groups: { label: string; lines: typeof lines }[] = []
  for (const l of lines) {
    const last = groups[groups.length - 1]
    if (last && (l.label === '' || l.label === last.label)) last.lines.push(l)
    else groups.push({ label: l.label, lines: [l] })
  }
  return (
    <article className={cn('text-foreground', className)}>
      <h1 className="font-page text-[1.75rem] font-bold tracking-tight">{doc.title}</h1>
      <p className="mt-1 text-[0.8125rem] text-muted-foreground">
        {doc.subject}, {doc.updatedAt.toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' })}
      </p>
      {type === 'homework' && <HomeworkPrintStrip doc={doc} pages={pages} />}
      {type === 'sticky_note' ? (
        <div className="mt-8 flex flex-wrap gap-4">{stickyPages(pages).map((p) => <StickyNote key={p.id} page={p} />)}</div>
      ) : <div className="mt-8 space-y-4">
        {groups.map((g, i) => (
          <section key={i} className="grid grid-cols-[3rem_1fr] gap-x-4">
            <span className="text-right font-mono text-[0.8125rem] text-muted-foreground">{g.label}</span>
            <div className="space-y-1">
              {g.lines.map((l, j) => (
                <p key={j} className={cn('break-inside-avoid font-page text-[1rem] leading-[1.6]', l.kind === 'printed' ? 'font-normal text-muted-foreground' : 'font-medium text-foreground')}>
                  <LineBody text={l.text} />
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>}
    </article>
  )
}
