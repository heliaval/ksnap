import { Link } from 'react-router'
import type { Doc } from '@/lib/types'

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

function ago(d: Date) {
  const h = Math.round((Date.now() - d.getTime()) / 3600_000)
  return h < 24 ? rtf.format(-Math.max(h, 1), 'hour') : rtf.format(-Math.round(h / 24), 'day')
}

export default function DocRow({ doc }: { doc: Doc }) {
  return (
    <Link
      to={`/docs/${doc.id}`}
      className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-0.5 border-b border-border px-2 py-3.5 outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-[minmax(0,1fr)_12rem_5rem_9rem] md:gap-y-0"
    >
      <span className="truncate text-[0.9375rem] font-medium">{doc.title}</span>
      <span className="col-span-2 row-start-2 truncate text-[0.8125rem] text-muted-foreground md:col-span-1 md:row-start-1">{doc.subject}</span>
      <span className="font-mono text-[0.8125rem] tabular-nums text-muted-foreground md:text-right">
        {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}
      </span>
      <span className="col-start-2 row-start-1 text-right text-[0.8125rem] text-muted-foreground md:col-start-auto">{ago(doc.updatedAt)}</span>
    </Link>
  )
}
