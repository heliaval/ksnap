import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import WhereLabel from './WhereLabel'

/** Gemini Nano on the laptop, or the cloud model when Nano is off, suggests a new page belongs to an existing document. The user decides. */
export default function GroupSuggestion({ into, pageNumber, source = 'device', onAccept, onKeep, pending, className }: { into: string; pageNumber: number; source?: 'device' | 'cloud'; onAccept?: () => void; onKeep?: () => void; pending?: boolean; className?: string }) {
  return (
    <div role="group" data-print="hide" aria-label="Suggested grouping" className={cn('print:hidden flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[6px] border border-border bg-card px-3 py-2.5', className)}>
      <WhereLabel where={source}>{source === 'device' ? 'Suggested on device' : 'Suggested in cloud'}</WhereLabel>
      <p className="min-w-0 flex-1 basis-56 text-[0.9375rem]">
        Looks like page <span className="font-mono">{pageNumber}</span> of <span className="font-medium">{into}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={onAccept} disabled={pending}>Add to that document</Button>
        <Button size="sm" variant="ghost" onClick={onKeep} disabled={pending}>Keep separate</Button>
      </div>
    </div>
  )
}
