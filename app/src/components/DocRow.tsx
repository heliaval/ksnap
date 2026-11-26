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
      className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 border-b border-border px-2 py-3.5 outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-[minmax(0,1fr)_5rem_9rem]"
    >
      <span className="min-w-0">
        <span className="block truncate text-[0.9375rem] font-medium text-foreground">{doc.title}</span>
        <span className="block truncate text-[0.8125rem] text-muted-foreground">{doc.subject}</span>
      </span>
      <span className="flex flex-col items-end gap-0.5 text-[0.8125rem] text-muted-foreground md:contents">
        <span className="font-mono tabular-nums md:text-right">
          {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}
        </span>
        <span className="text-right">{ago(doc.updatedAt)}</span>
      </span>
    </Link>
  )
}
