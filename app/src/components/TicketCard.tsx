import type { ReactNode } from 'react'
import { Link } from 'react-router'
import mark from '@/assets/brand/ksnap-mark.svg'
import TearTicket from '@/components/ui/tear-ticket'
import { useThumb } from '@/lib/useThumb'
import { useCursorLight } from '@/lib/useCursorLight'
import { Light } from '@/components/DocCard'
import { PAPER_TINT } from '@/lib/paper'
import { stubDate } from '@/lib/date'
import type { Doc } from '@/lib/types'

// one shape for every card: square, stub along the bottom. TearTicket scales it down to the cell width.
const W = 480
const H = 480
const STUB = 120

export default function TicketCard({ doc, below, loadThumb, scope, actions }: {
  doc: Doc
  below?: ReactNode
  actions?: ReactNode
  loadThumb?: (doc: Doc) => Promise<string | null>
  scope?: string
}) {
  const { ref, src } = useThumb(doc, true, loadThumb, scope)
  const light = useCursorLight<HTMLDivElement>()
  const lean = window.matchMedia?.('(pointer: fine)').matches && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const f = doc.fields ?? {}
  const tint = doc.paper?.color && PAPER_TINT[doc.paper.color]
  const title = f.Event || doc.title || 'Untitled'
  const line = [f.Time, f.Seat && 'Seat ' + f.Seat, f.Number && 'No. ' + f.Number].filter(Boolean).join(' · ')

  return (
    <div data-shape="ticket_or_pass" className="flex min-w-0 flex-col">
      <div ref={ref} className="relative mx-auto w-full max-w-[480px]">
        <TearTicket
          width={W} height={H} stubSize={STUB} orientation="vertical" radius={8} rotate={0}
          background={tint || 'var(--card)'} stubBackground="var(--secondary)" color="var(--foreground)"
          border borderColor="var(--border)" borderWidth={1.5} holes={12} holeSize={7} notch={8}
          image={src ?? undefined} imageRadius={6} scrim={false} parallax={0}
          className="overflow-clip [overflow-clip-margin:8px] [&_img]:object-contain!"
          tilt={!!lean} tiltMax={12} tiltReach={120} keyboard={false}
          stub={(
            <div className="flex size-full flex-col items-center justify-center gap-1 px-2 text-center">
              <span data-stub-date className="font-mono text-[calc(1.375rem/var(--tt-fit))] leading-tight font-semibold tabular-nums text-foreground">{stubDate(f.Date, doc.updatedAt)}</span>
              {f.Seat && <span className="font-mono text-[calc(0.8125rem/var(--tt-fit))] text-primary">{f.Seat}</span>}
            </div>
          )}
        >
          <div ref={light} className="relative size-full">
            {!src && (
              <div aria-hidden className="absolute inset-x-2 top-2 bottom-[24%] flex items-center justify-center rounded-[6px] bg-accent">
                <img src={mark} alt="" className="size-14 opacity-70" />
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 flex h-[24%] flex-col justify-center px-4 pb-1">
              <span className="block truncate font-page text-[max(1.125rem,calc(1.0625rem/var(--tt-fit)))] leading-tight font-bold text-foreground">{title}</span>
              {line && <span className="block truncate font-mono text-[max(0.8125rem,calc(0.6875rem/var(--tt-fit)))] leading-tight text-primary">{line}</span>}
            </div>
            <Light />
          </div>
        </TearTicket>
        <Link
          to={'/docs/' + doc.id}
          aria-label={'Open ' + (doc.title || 'Untitled')}
          className="absolute inset-0 z-10 rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
        {actions && <div className="absolute top-1 right-1 z-20">{actions}</div>}
      </div>
      {below && <div className="mt-4">{below}</div>}
    </div>
  )
}
