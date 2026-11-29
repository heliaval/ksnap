import { CloudIcon, CpuIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import WhereLabel from './WhereLabel'

export type DeviceState = 'unavailable' | 'ready' | 'downloading' | 'on'

export default function DeviceControl({ state, progress = 0, onTurnOn }: { state: DeviceState; progress?: number; onTurnOn?: () => void }) {
  return (
    <div data-print="hide" className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-2 rounded-[6px] border border-border bg-card px-3 py-2 text-[0.9375rem] print:hidden">
      {state === 'unavailable' && (
        <>
          <CloudIcon className="size-4 shrink-0 text-muted-foreground" />
          <p className="min-w-0 flex-1 basis-64 text-muted-foreground">On-device AI is not available in this browser. Filing, grouping, search and LaTeX fixes run in the cloud.</p>
        </>
      )}
      {state === 'ready' && (
        <>
          <CpuIcon className="size-4 shrink-0 text-muted-foreground" />
          <p className="min-w-0 flex-1 basis-64 text-muted-foreground">On-device AI is off. Turn it on to file documents, suggest page groups, search and fix LaTeX on this laptop, after a one-time download.</p>
          <Button onClick={onTurnOn} className="h-auto min-h-8 max-w-full whitespace-normal py-1.5">Turn on on-device AI</Button>
        </>
      )}
      {state === 'downloading' && (
        <Progress value={progress} className="flex-1 items-center gap-x-4 gap-y-2" aria-label="Downloading on-device AI">
          <span>Downloading on-device AI</span>
          <span className="order-last ml-auto font-mono text-[0.8125rem] tabular-nums text-muted-foreground">{progress}%</span>
        </Progress>
      )}
      {state === 'on' && (
        <>
          <WhereLabel where="device">On-device AI is on</WhereLabel>
          <p className="min-w-0 flex-1 basis-64 text-muted-foreground">Filing, grouping, search and LaTeX fixes run on this laptop.</p>
        </>
      )}
    </div>
  )
}
