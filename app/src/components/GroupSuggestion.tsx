import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import WhereLabel from './WhereLabel'

/** Gemini Nano on the laptop suggests a new page belongs to an existing document. The user decides. */
export default function GroupSuggestion({ into, pageNumber, onAccept, onKeep, className }: { into: string; pageNumber: number; onAccept?: () => void; onKeep?: () => void; className?: string }) {
  return (
    <div role="group" aria-label="Suggested grouping" className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[6px] border border-border bg-card px-3 py-2.5', className)}>
      <WhereLabel where="device">Suggested on device</WhereLabel>
      <p className="min-w-0 flex-1 basis-56 text-[0.9375rem]">
        Looks like page <span className="font-mono">{pageNumber}</span> of <span className="font-medium">{into}</span>
      </p>
      <div className="flex gap-2">
        <Button size="sm" onClick={onAccept}>Add to that document</Button>
        <Button size="sm" variant="ghost" onClick={onKeep}>Keep separate</Button>
      </div>
    </div>
  )
}
