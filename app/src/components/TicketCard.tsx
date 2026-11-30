import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import mark from '@/assets/brand/ksnap-mark.svg'
import TearTicket from '@/components/ui/tear-ticket'
import { useThumb } from '@/lib/useThumb'
import { PAPER_TINT } from '@/lib/paper'
import type { Doc } from '@/lib/types'

const W = 560
const H = 250
const STUB = 150
const REACH = 260 // px beyond the ticket where it still leans toward the pointer, same as TearTicket's own tiltReach
const clamp = (v: number) => Math.min(1, Math.max(-1, v))
// ponytail: read once per render, no change listener; a pointer or motion setting that flips mid-session applies on the next render
const media = (q: string) => window.matchMedia?.(q)?.matches ?? false

/** The large ticket: TearTicket for a fine pointer without reduced motion, flat otherwise. Shadow and sheen exist only while the card leans. */
export default function TicketCard({ doc, below, loadThumb, scope }: {
  doc: Doc
  below?: ReactNode
  loadThumb?: (doc: Doc) => Promise<string | null>
  scope?: string
}) {
  const { ref, src } = useThumb(doc, true, loadThumb, scope)
  const lean = media('(pointer: fine)') && !media('(prefers-reduced-motion: reduce)')
  const wrap = useRef<HTMLDivElement>(null)
  const shadow = useRef<HTMLDivElement>(null)
  const sheen = useRef<HTMLDivElement>(null)
  const f = doc.fields ?? {}
  const tint = doc.paper?.color && PAPER_TINT[doc.paper.color]
  const title = f.Event || doc.title || 'Untitled'
  const line = [f.Time, f.Seat && `Seat ${f.Seat}`, f.Number && `No. ${f.Number}`].filter(Boolean).join(' · ')

  useEffect(() => {
    if (!lean) return
    const rest = () => {
      if (shadow.current) shadow.current.style.opacity = '0'
      if (sheen.current) sheen.current.style.opacity = '0'
    }
    const move = (e: PointerEvent) => {
      const w = wrap.current, sh = shadow.current, sn = sheen.current
      if (!w || !sh || !sn) return
      const r = w.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      if (e.pointerType === 'touch' || Math.abs(dx) > r.width / 2 + REACH || Math.abs(dy) > r.height / 2 + REACH) return rest()
      const nx = clamp(dx / (r.width / 2 + REACH))
      const ny = clamp(dy / (r.height / 2 + REACH))
      const lean = Math.min(1, Math.hypot(nx, ny) * 2)
      sh.style.opacity = String(0.12 * lean)
      sh.style.transform = `translate(${-nx * 18}px, ${-ny * 18}px)`
      const s = sn.getBoundingClientRect()
      const inside = e.clientX >= s.left && e.clientX <= s.right && e.clientY >= s.top && e.clientY <= s.bottom
      sn.style.opacity = inside ? String(lean) : '0'
      sn.style.background = `radial-gradient(circle at ${((e.clientX - s.left) / s.width) * 100}% ${((e.clientY - s.top) / s.height) * 100}%, rgb(255 255 255 / 0.4), transparent 55%)`
    }
    window.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', rest)
    return () => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', rest) }
  }, [lean])

  return (
    <div data-shape="ticket_or_pass" className="flex min-w-0 flex-col sm:col-span-2 lg:col-span-2">
      <div ref={(e) => { wrap.current = e; ref(e) }} className="relative mx-auto" style={{ width: `min(${W}px, 100%)` }}>
        {lean && <div ref={shadow} data-depth aria-hidden className="pointer-events-none absolute inset-0 rounded-[6px] bg-foreground opacity-0 blur-xl transition-opacity duration-200" />}
        <TearTicket
          width={W} height={H} stubSize={STUB} radius={6} rotate={0}
          background={tint || 'var(--card)'} stubBackground={tint || 'var(--secondary)'} color="var(--foreground)" border={false}
          image={src ?? undefined} imageRadius={6} parallax={0} className="[&_img]:object-contain!"
          tilt={lean} tiltMax={9} tiltReach={REACH} keyboard={false}
          stub={(
            <div className="flex size-full flex-col items-center justify-center gap-1 px-2 text-center">
              {f.Date && <span className="font-mono text-[1.5rem] leading-tight font-semibold tabular-nums text-foreground">{f.Date}</span>}
              {f.Seat && <span className="font-mono text-[0.8125rem] text-primary">{f.Seat}</span>}
            </div>
          )}
        >
          <div className="relative size-full">
            {!src && (
              <div aria-hidden className="absolute top-2 left-2 flex items-center justify-center rounded-[6px] bg-accent" style={{ width: 'calc(100% - 16px)', height: `${H * 0.78 - 16}px` }}>
                <img src={mark} alt="" className="size-14 opacity-70" />
              </div>
            )}
            <span className="absolute top-4 left-4 rounded-full border border-border bg-background px-2 py-0.5 text-[0.6875rem] text-muted-foreground">Ticket</span>
            <div className="absolute inset-x-0 bottom-0 flex flex-col justify-center px-4 pb-1" style={{ height: `${H * 0.22}px` }}>
              <span className="block truncate font-page text-[1.125rem] leading-tight font-bold text-foreground">{title}</span>
              {line && <span className="block truncate font-mono text-[0.8125rem] text-primary">{line}</span>}
            </div>
            {lean && <div ref={sheen} data-depth aria-hidden className="pointer-events-none absolute inset-0 opacity-0" />}
          </div>
        </TearTicket>
        <Link
          to={`/docs/${doc.id}`}
          aria-label={`Open ${doc.title || 'Untitled'}`}
          className="absolute top-0 left-0 z-10 h-full rounded-l-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          style={{ width: `${((W - STUB) / W) * 100}%` }}
        />
      </div>
      {below && <div className="mt-4">{below}</div>}
    </div>
  )
}
