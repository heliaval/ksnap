import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { detectedType, maskDigits } from '@/lib/doctype'
import { grainUrl } from '@/lib/grain'
import type { Doc, DocType } from '@/lib/types'

const ANGLES = [-4, 2, -2, 3, 0, -3, 1]
// Laptop slots, in the margins beside the bar column (the column is the positioned parent): [side, offset from the column, top].
const SLOTS: ['l' | 'r', number, number][] = [['l', 16, 56], ['r', 16, 84], ['l', 36, 150], ['r', 40, 176]]
const SAMPLES: { id: string; title: string; shape: DocType }[] = [
  { id: 's1', title: 'Sample', shape: 'sticky_note' },
  { id: 's2', title: 'Sample', shape: 'receipt' },
  { id: 's3', title: 'Sample', shape: 'ticket_or_pass' },
]
const SIZE: Record<DocType, string> = {
  sticky_note: 'h-24 w-24',
  receipt: 'h-[7.5rem] w-20',
  ticket_or_pass: 'h-14 w-32',
  homework: 'h-20 w-28',
  gift_card: 'h-[5.05rem] w-32', // 128 / 1.586
  other: 'h-28 w-[5.5rem]',
}
const bar = 'h-1 rounded-[1px] bg-border'

function Face({ shape, title }: { shape: DocType; title: string }) {
  // Drawn with CSS content so the library rows stay the only text node for a title.
  const label = <span aria-hidden data-title={title} className="block truncate font-page text-[0.75rem] leading-4 text-card-foreground after:content-[attr(data-title)]" />
  let body: ReactNode
  if (shape === 'sticky_note') body = <>{label}<span className={`${bar} mt-2 block w-full`} /><span className={`${bar} mt-1.5 block w-2/3`} /></>
  else if (shape === 'receipt') body = <>{label}{[0, 1, 2, 3].map((i) => <span key={i} className="mt-1.5 flex justify-between gap-1"><span className={`${bar} w-1/2`} /><span className={`${bar} w-1/4`} /></span>)}</>
  else if (shape === 'ticket_or_pass') body = <><span className="block w-[68%]">{label}</span><span className={`${bar} mt-1.5 block w-[50%]`} /></>
  else if (shape === 'homework') body = <>{label}{[0, 1, 2].map((i) => <span key={i} className="mt-2.5 block border-b border-border" />)}</>
  else if (shape === 'gift_card') body = <>{label}<span className="absolute inset-x-2 bottom-2 flex gap-1.5">{[0, 1, 2, 3].map((i) => <span key={i} className="h-2 flex-1 rounded-[1px] bg-border" />)}</span></>
  else body = <>{label}<span className={`${bar} mt-2 block w-3/4`} /></>
  const home = shape === 'homework' ? 'border-l-[14px] border-l-muted' : ''
  return (
    <>
      <span aria-hidden className="absolute inset-0 translate-x-[3px] translate-y-[3px] rounded-[6px] border-2 border-border" />
      <span className={`relative block overflow-hidden rounded-[6px] border border-border ${shape === 'sticky_note' ? 'bg-accent' : 'bg-card'} ${home} ${shape === 'receipt' ? 'border-b-2 border-b-border border-dashed' : ''} ${SIZE[shape]} p-2`}>
        {body}
        {shape === 'ticket_or_pass' && (
          <>
            <span className="absolute inset-y-0 left-[72%] border-l border-dashed border-border" />
            <span className="absolute -top-1.5 left-[72%] size-3 -translate-x-1/2 rounded-full border border-border bg-background" />
            <span className="absolute -bottom-1.5 left-[72%] size-3 -translate-x-1/2 rounded-full border border-border bg-background" />
          </>
        )}
        <span aria-hidden className="pointer-events-none absolute inset-0 opacity-10 mix-blend-multiply" style={{ backgroundImage: `url("${grainUrl()}")` }} />
      </span>
    </>
  )
}

const still = () => !!window.matchMedia?.('(pointer: coarse)').matches || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** The latest documents as flat paper shapes around the prompt bar; three decorative samples when there are none. */
export default function PaperObjects({ docs }: { docs: Doc[] }) {
  const empty = docs.length === 0
  const items = empty
    ? SAMPLES
    : docs.slice(0, 7).map((d) => ({ id: d.id, title: d.title, shape: d.docTypeUser ?? detectedType([], d.subject) }))
  const [move] = useState(() => !still())
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const spring = { stiffness: 120, damping: 20 }
  const near = { x: useSpring(useTransform(mx, (v) => -v * 6), spring), y: useSpring(useTransform(my, (v) => -v * 6), spring) }
  const far = { x: useSpring(useTransform(mx, (v) => -v * 12), spring), y: useSpring(useTransform(my, (v) => -v * 12), spring) }
  useEffect(() => {
    if (!move) return
    const on = (e: PointerEvent) => {
      mx.set((e.clientX / window.innerWidth) * 2 - 1)
      my.set((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', on)
    return () => window.removeEventListener('pointermove', on)
  }, [move, mx, my])
  return (
    <div
      aria-hidden={empty || undefined}
      className={`mt-5 flex gap-5 overflow-x-auto px-2 py-3 lg:mt-0 lg:justify-center lg:gap-0 lg:overflow-visible lg:px-0 lg:py-0 ${items.length > 4 ? 'lg:mt-8 lg:min-h-[6.5rem]' : ''}`}
    >
      {items.map((it, i) => {
        const slot = SLOTS[i]
        const place = slot ? { top: slot[2], [slot[0] === 'l' ? 'right' : 'left']: `calc(100% + ${slot[1]}px)` } : undefined
        const shape = it.shape
        const title = shape === 'gift_card' ? maskDigits(it.title) : it.title
        const cls = 'relative block shrink-0 outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring'
        const face = <Face shape={shape} title={title || 'Untitled'} />
        return (
          <motion.div
            key={it.id}
            data-layer={i % 2 ? 'far' : 'near'}
            className={`shrink-0 ${slot ? 'lg:absolute' : 'lg:-ml-2 lg:first:ml-0'}`}
            style={{ ...place, ...(move ? (i % 2 ? far : near) : null) }}
          >
            {empty ? (
              <div data-shape={shape} className={cls} style={{ rotate: `${ANGLES[i]}deg` }}>{face}</div>
            ) : (
              <Link
                to={`/docs/${it.id}`}
                data-shape={shape}
                aria-label={`Open ${title || 'Untitled'}`}
                className={`${cls} hover:-translate-y-1 focus-visible:-translate-y-1 pointer-coarse:min-h-11`}
                style={{ rotate: `${ANGLES[i]}deg` }}
              >
                {face}
              </Link>
            )}
          </motion.div>
        )
      })}
    </div>
  )
}
