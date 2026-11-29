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

/** The view for the document's type, shown between the title block and the pages. Other types show nothing yet. */
export default function TypeView({ type, doc, pages }: { type: DocType; doc: Doc; pages: Page[] }) {
  const notes = type === 'sticky_note' ? stickyPages(pages) : []
  if (notes.length === 0) return null
  return (
    <div className="mb-2">
      <div className="flex flex-wrap gap-4">{notes.map((p) => <StickyNote key={p.id} page={p} />)}</div>
      <TagList tags={doc.tags} className="mt-3" />
    </div>
  )
}
