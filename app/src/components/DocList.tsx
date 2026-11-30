import type { ReactNode } from 'react'
import DocRow from '@/components/DocRow'
import type { Doc } from '@/lib/types'

export default function DocList({ rows, below, uid, actions }: {
  actions?: (doc: Doc) => ReactNode
  rows: { d: Doc; why?: string }[]
  below: (id: string) => ReactNode
  uid?: string // set on the live library: older rows then make their own picture
}) {
  return (
    <div className="border-t border-border">
      {rows.map(({ d, why }) => <DocRow key={d.id} doc={d} why={why} below={below(d.id)} uid={uid} actions={actions?.(d)} />)}
    </div>
  )
}
