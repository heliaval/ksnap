import type { ReactNode } from 'react'
import DocRow from '@/components/DocRow'
import type { Doc } from '@/lib/types'

export default function DocList({ rows, below }: {
  rows: { d: Doc; why?: string }[]
  below: (id: string) => ReactNode
  loadThumb?: (doc: Doc) => Promise<string | null> // used from the cards task on
}) {
  return (
    <div className="border-t border-border">
      {rows.map(({ d, why }) => <DocRow key={d.id} doc={d} why={why} below={below(d.id)} />)}
    </div>
  )
}
