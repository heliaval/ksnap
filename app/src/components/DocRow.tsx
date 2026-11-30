import { Link } from 'react-router'
import { cardShape } from '@/components/DocCard'
import type { ReactNode } from 'react'
import type { Doc } from '@/lib/types'
import { backfillThumb } from '@/data/thumb'
import { useThumb } from '@/lib/useThumb'

/** "Nov 26" this year, "Nov 26, 2025" otherwise. */
export const shortDate = (d: Date, now = new Date()) =>
  d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() !== now.getFullYear() && { year: 'numeric' }) })

/** A ticket's own date, short ("Dec 3"), the first day of a range. Text that is not a date stays as written; no date at all falls back to the document's. */
export function stubDate(raw: string | undefined, fallback: Date, now = new Date()) {
  const t = raw?.trim()
  if (!t) return shortDate(fallback, now)
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t) // read as a local day, not UTC midnight
  const first = t.split(/\s*[–—]\s*|\s+(?:-|to)\s+/)[0].replace(/(\d)-\d{1,2}$/, '$1') // "Dec 3-5" → "Dec 3"
  const d = iso ? new Date(+iso[1], +iso[2] - 1, +iso[3]) : new Date(first)
  if (Number.isNaN(d.getTime())) return t
  if (!iso && !/\d{4}/.test(first)) d.setFullYear(now.getFullYear()) // "Dec 6" parses as 2001
  return shortDate(d, now)
}

const box = 'flex h-[4.5rem] w-14 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-border bg-card'

/** Fixed-size picture slot, so a thumbnail arriving later never moves the row. Gift cards never show the photo. */
function Thumb({ doc, thumb, uid }: { doc: Doc; thumb?: string | null; uid?: string }) {
  const giftCard = cardShape(doc) === 'gift_card'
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

export default function DocRow({ doc, why, below, thumb, uid, actions }: { doc: Doc; why?: string; below?: ReactNode; thumb?: string | null; uid?: string; actions?: ReactNode }) {
  return (
    <div className="border-b border-border">
      <div className="flex items-center">
        <Link
          to={`/docs/${doc.id}`}
          className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-2 py-3 md:gap-x-6 outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-[auto_minmax(0,1fr)_5rem_9rem]"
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
            <span className="text-right">{shortDate(doc.updatedAt)}</span>
          </span>
        </Link>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
      {below && <div className="px-2 pb-3.5">{below}</div>}
    </div>
  )
}
