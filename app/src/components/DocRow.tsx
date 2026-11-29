import { Link } from 'react-router'
import { detectedType } from '@/lib/doctype'
import type { ReactNode } from 'react'
import type { Doc } from '@/lib/types'
import { backfillThumb } from '@/data/thumb'
import { useThumb } from '@/lib/useThumb'

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function relativeTime(d: Date, now = new Date()) {
  const m = Math.floor((now.getTime() - d.getTime()) / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return rtf.format(-m, 'minute')
  if (m < 1440) return rtf.format(-Math.floor(m / 60), 'hour')
  return rtf.format(-Math.floor(m / 1440), 'day')
}

const box = 'flex h-[4.5rem] w-14 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-border bg-card'

/** Fixed-size picture slot, so a thumbnail arriving later never moves the row. Gift cards never show the photo. */
function Thumb({ doc, thumb, uid }: { doc: Doc; thumb?: string | null; uid?: string }) {
  const giftCard = (doc.docTypeUser ?? detectedType([], doc.subject)) === 'gift_card'
  const { ref, src: made } = useThumb(doc, !!uid && !giftCard, uid ? (d) => backfillThumb(uid, d) : undefined, uid)
  const src = thumb ?? made
  if (giftCard) {
    return (
      <span data-testid="thumb-masked" aria-hidden className={box}>
        <span className="flex h-9 w-11 flex-col justify-between rounded-[3px] border border-border bg-muted p-1">
          <span className="h-1 w-3 rounded-full bg-border" />
          <span className="font-mono text-[0.5rem] leading-none tracking-widest text-muted-foreground">••••</span>
        </span>
      </span>
    )
  }
  if (src) {
    return <span ref={ref} className={box}><img src={src} alt="" loading="lazy" decoding="async" className="size-full object-contain" /></span>
  }
  return (
    <span ref={ref} data-testid="thumb-empty" aria-hidden className={box}>
      <svg viewBox="0 0 24 30" className="h-8 w-6 text-border" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M3 1.5h11l7 7v20H3z" strokeLinejoin="round" />
        <path d="M14 1.5v7h7M7 14h10M7 18h10M7 22h6" strokeLinecap="round" />
      </svg>
    </span>
  )
}

export default function DocRow({ doc, why, below, thumb, uid }: { doc: Doc; why?: string; below?: ReactNode; thumb?: string | null; uid?: string }) {
  return (
    <div className="border-b border-border">
    <Link
      to={`/docs/${doc.id}`}
      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-2 py-3 md:gap-x-6 outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-[auto_minmax(0,1fr)_5rem_9rem]"
    >
      <Thumb doc={doc} thumb={thumb} uid={uid} />
      <span className="min-w-0">
        <span className="block truncate font-page text-[0.9375rem] font-medium text-foreground">
          {doc.title || (doc.pageCount > 0 && doc.titleSource === null ? <span className="text-muted-foreground">Filing…</span> : 'Untitled')}
        </span>
        <span className="block truncate text-[0.8125rem] text-muted-foreground">{doc.subject}</span>
        {why && <span className="mt-0.5 block text-[0.8125rem] text-foreground">{why}</span>}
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
