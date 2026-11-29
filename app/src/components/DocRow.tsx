import { Link } from 'react-router'
import TagList from './TagList'
import type { ReactNode } from 'react'
import type { Doc } from '@/lib/types'

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function relativeTime(d: Date, now = new Date()) {
  const m = Math.floor((now.getTime() - d.getTime()) / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return rtf.format(-m, 'minute')
  if (m < 1440) return rtf.format(-Math.floor(m / 60), 'hour')
  return rtf.format(-Math.floor(m / 1440), 'day')
}

export default function DocRow({ doc, why, below }: { doc: Doc; why?: string; below?: ReactNode }) {
  return (
    <div className="border-b border-border">
    <Link
      to={`/docs/${doc.id}`}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 px-2 py-3.5 outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-[minmax(0,1fr)_5rem_9rem]"
    >
      <span className="min-w-0">
        <span className="block truncate font-page text-[0.9375rem] font-medium text-foreground">
          {doc.title || (doc.pageCount > 0 && doc.titleSource === null ? <span className="text-muted-foreground">Filing…</span> : 'Untitled')}
        </span>
        <span className="block truncate text-[0.8125rem] text-muted-foreground">{doc.subject}</span>
        {why && <span className="mt-0.5 block text-[0.8125rem] text-foreground">{why}</span>}
        <TagList tags={doc.tags} className="mt-1.5" />
      </span>
      <span className="flex flex-col items-end gap-0.5 text-[0.8125rem] text-muted-foreground md:contents">
        <span className="font-mono tabular-nums md:text-right">
          {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}
        </span>
        <span className="text-right">{relativeTime(doc.updatedAt)}</span>
      </span>
    </Link>
    {below && <div className="px-2 pb-3.5">{below}</div>}
    </div>
  )
}
