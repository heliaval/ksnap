import type { ReactNode } from 'react'
import DocCard, { cardShape } from '@/components/DocCard'
import TicketCard from '@/components/TicketCard'
import type { Doc } from '@/lib/types'

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000)
const base = { titleUserSet: false, titleSource: 'device' as const, pageCount: 1, tags: [] }
const SAMPLES: Doc[] = [
  { ...base, id: 's1', title: 'Harbor Line day pass', subject: 'Ticket', docTypeUser: 'ticket_or_pass', fields: { Event: 'Harbor Line day pass', Date: 'Dec 6', Time: '9:30 AM', Seat: 'B14' }, updatedAt: hoursAgo(6) },
  { ...base, id: 's2', title: 'Corner Cafe', subject: 'Receipt', docTypeUser: 'receipt', fields: { Store: 'Corner Cafe', Total: '$18.40' }, updatedAt: hoursAgo(30) },
  { ...base, id: 's3', title: 'Reminders for the week', subject: 'Sticky note', docTypeUser: 'sticky_note', searchText: 'Call the dentist. Return library books. Buy stamps.', updatedAt: hoursAgo(5) },
]

/** Uneven grid of document cards. With no documents it shows three inert samples. */
export default function DocGrid({ docs, below, loadThumb, scope }: {
  docs: Doc[]
  below?: (id: string) => ReactNode
  loadThumb?: (doc: Doc) => Promise<string | null>
  scope?: string
}) {
  const grid = 'grid grid-flow-row-dense grid-cols-1 gap-5 pb-2 sm:grid-cols-2 lg:grid-cols-4'
  if (docs.length === 0) {
    return <div inert data-testid="doc-grid" className={grid}>{SAMPLES.map((d) => <DocCard key={d.id} doc={d} sample />)}</div>
  }
  const big = new Set(docs.filter((d) => cardShape(d) === 'ticket_or_pass').slice(0, 4).map((d) => d.id)) // the 3D card is costly: four at most, the rest stay flat
  return <div data-testid="doc-grid" className={grid}>{docs.map((d) => big.has(d.id)
    ? <TicketCard key={d.id} doc={d} below={below?.(d.id)} loadThumb={loadThumb} scope={scope} />
    : <DocCard key={d.id} doc={d} below={below?.(d.id)} loadThumb={loadThumb} scope={scope} />)}</div>
}
