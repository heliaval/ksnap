import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import DocCard from '@/components/DocCard'
import { cardShape } from '@/lib/doctype'
import TicketCard from '@/components/TicketCard'
import type { Doc } from '@/lib/types'

/** Grid of equal-height document cards, three per row on desktop. A non-interactive sample, when given, comes first. */
export default function DocGrid({ docs, sample, below, loadThumb, scope, actions, onShowScan }: {
  docs: Doc[]
  sample?: Doc
  below?: (id: string) => ReactNode
  loadThumb?: (doc: Doc) => Promise<string | null>
  scope?: string
  actions?: (doc: Doc) => ReactNode
  onShowScan?: (doc: Doc) => void
}) {
  if (docs.length === 0 && !sample) return null
  const big = new Set(docs.filter((d) => cardShape(d) === 'ticket_or_pass').slice(0, 4).map((d) => d.id)) // the 3D card is costly: four at most, the rest stay flat
  return (
    <div className="@container">
    <div data-testid="doc-grid" className="grid grid-flow-row-dense grid-cols-1 gap-5 pb-2 [--cols:1] [--card-h:calc((100cqw-(var(--cols)-1)*1.25rem)/var(--cols)*0.8)] sm:grid-cols-2 sm:[--cols:2] lg:grid-cols-3 lg:[--cols:3]">
      {sample && <motion.div aria-hidden layoutId="tutorial-sample" data-testid="tutorial-sample" className="min-w-0"><DocCard doc={sample} sample /></motion.div>}
      {docs.map((d) => big.has(d.id)
        ? <TicketCard key={d.id} doc={d} below={below?.(d.id)} loadThumb={loadThumb} scope={scope} actions={actions?.(d)} onShowScan={onShowScan} />
        : <DocCard key={d.id} doc={d} below={below?.(d.id)} loadThumb={loadThumb} scope={scope} actions={actions?.(d)} onShowScan={onShowScan} />)}
    </div>
    </div>
  )
}
