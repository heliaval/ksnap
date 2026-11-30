import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import mark from '@/assets/brand/ksnap-mark.svg'
import CalendarButton from '@/components/CalendarButton'
import TearTicket from '@/components/ui/tear-ticket'
import { useThumb } from '@/lib/useThumb'
import { useCursorLight } from '@/lib/useCursorLight'
import { CARD_H, Count, Light, MAT, ScanButton } from '@/components/DocCard'
import { TYPE_LABEL } from '@/lib/doctype'
import { PAPER_TINT } from '@/lib/paper'
import { stubDate } from '@/lib/date'
import type { Doc } from '@/lib/types'

// the ticket is two columns wide at the shared card height; it measures its own cell so TearTicket draws at exactly that size.
const FALLBACK = { w: 960, h: 384 }

export default function TicketCard({ doc, below, loadThumb, scope, actions, onShowScan }: {
  doc: Doc
  onShowScan?: (doc: Doc) => void
  below?: ReactNode
  actions?: ReactNode
  loadThumb?: (doc: Doc) => Promise<string | null>
  scope?: string
}) {
  const { ref: thumbRef, src } = useThumb(doc, true, loadThumb, scope)
  const box = useRef<HTMLDivElement | null>(null)
  const [{ w, h }, setSize] = useState(FALLBACK)
  const ref = useCallback((n: HTMLDivElement | null) => { box.current = n; thumbRef(n) }, [thumbRef])
  useEffect(() => {
    const n = box.current
    if (!n || typeof ResizeObserver !== 'function') return
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect
      if (width > 0 && height > 0) setSize({ w: Math.round(width), h: Math.round(height) })
    })
    ro.observe(n)
    return () => ro.disconnect()
  }, [])
  const stubW = Math.round(Math.min(w * 0.24, 200))
  const light = useCursorLight<HTMLDivElement>()
  const lean = window.matchMedia?.('(pointer: fine)').matches && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const f = doc.fields ?? {}
  const tint = doc.paper?.color && PAPER_TINT[doc.paper.color]
  const title = f.Event || doc.title || 'Untitled'
  const cluster = !!(actions || onShowScan) // Show scan and More sit in a row left of the perforation
  const line = [f.Time, f.Seat && 'Seat ' + f.Seat, f.Number && 'No. ' + f.Number].filter(Boolean).join(' · ')

  return (
    <div data-shape="ticket_or_pass" className="isolate flex min-w-0 flex-col sm:col-span-2">
      <div ref={ref} className={`relative w-full ${CARD_H}`}>
        <TearTicket
          width={w} height={h} stubSize={stubW} orientation="horizontal" radius={8} rotate={0}
          background={tint || 'var(--card)'} stubBackground="var(--secondary)" color="var(--foreground)"
          border borderColor="var(--border)" borderWidth={1.5} holes={8} holeSize={7} notch={8}
          scrim={false} parallax={0}
          className="overflow-clip [overflow-clip-margin:8px]"
          tilt={!!lean} tiltMax={12} tiltReach={120} keyboard={false}
          stub={(
            <div className="flex size-full flex-col items-center justify-center gap-1 px-2 text-center">
              <span data-stub-date className="font-mono text-[1.375rem] leading-tight font-semibold tabular-nums text-foreground">{stubDate(f.Date, doc.updatedAt)}</span>
              {f.Seat && <span className="font-mono text-[0.8125rem] text-primary">{f.Seat}</span>}
            </div>
          )}
        >
          <div ref={light} className={`relative flex size-full gap-4 p-3 max-sm:flex-col max-sm:gap-2 ${cluster ? 'max-sm:pt-12 max-sm:pointer-coarse:pt-14' : ''}`}>
            {/* the white mat hugs the photo, whole and uncropped, so no empty bands around it */}
            <div className="flex min-h-0 min-w-0 flex-[1.4] items-center max-sm:justify-center">
              {src ? <img src={src} alt="" className={MAT} /> : <img src={mark} alt="" className="size-14 opacity-70" />}
            </div>
            <div className={`flex min-w-0 flex-1 flex-col justify-center gap-1 max-sm:flex-none ${cluster ? 'sm:pt-11 sm:pointer-coarse:pt-13' : ''}`}>
              <span className="block text-[0.75rem] text-muted-foreground">{TYPE_LABEL.ticket_or_pass}</span>
              <span className="line-clamp-2 block font-page text-[1.375rem] leading-tight font-bold text-foreground">{title}</span>
              {line && <span className="block truncate font-mono text-[0.8125rem] leading-tight text-primary">{line}</span>}
              <span className="text-[0.75rem] text-muted-foreground"><Count doc={doc} /></span>
            </div>
            <Light />
          </div>
        </TearTicket>
        <Link
          to={'/docs/' + doc.id}
          aria-label={'Open ' + (doc.title || 'Untitled')}
          className="absolute inset-0 z-10 rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
        <div className="absolute right-0 bottom-1 z-20 flex justify-center" style={{ width: stubW }}><CalendarButton doc={doc} variant="icon" /></div>
        {cluster && <div className="absolute top-2 z-20 flex items-center gap-1" style={{ right: stubW + 8 }}>{onShowScan && <ScanButton doc={doc} onShowScan={onShowScan} />}{actions}</div>}
      </div>
      {below && <div className="mt-4">{below}</div>}
    </div>
  )
}
