import { motion, useReducedMotion } from 'motion/react'
import TagList from '@/components/TagList'
import WhereLabel from '@/components/WhereLabel'
import { tutorialAsset } from '@/components/tutorial/assets'
import { cn } from '@/lib/utils'

const NOTE_LINES = ['Milk, eggs, rice', 'Call the dentist', 'Stamps']

/** The one sticky note: the dropped-in artwork when it exists, else a square in the accent colour. */
function Note({ className }: { className?: string }) {
  const src = tutorialAsset('sticky-note.svg')
  const size = 'size-28 sm:size-44'
  if (src) return <img src={src} alt="" className={cn(size, 'object-contain', className)} />
  return (
    <div
      data-testid="note-placeholder"
      className={cn('flex shrink-0 flex-col justify-center gap-2 rounded-[6px] border border-border bg-accent px-2 text-accent-foreground sm:px-4', size, className)}
    >
      {NOTE_LINES.map((l) => <span key={l} className="font-page text-[0.75rem] leading-tight sm:text-[0.9375rem]">{l}</span>)}
    </div>
  )
}

export type SamplePhase = 'arrive' | 'read' | 'filed' | 'open'

/** A sample note and what kSnap does with it, one phase at a time. Reduced motion renders the phase's end state. */
export default function SampleNote({ phase }: { phase: SamplePhase }) {
  const rm = !!useReducedMotion()
  const from = <T extends object>(v: T) => (rm ? false : v)
  const ease = (delay = 0, duration = 0.3) => (rm ? { duration: 0 } : { delay, duration, ease: [0.22, 1, 0.36, 1] as const })
  const read = phase !== 'arrive'
  const filed = phase === 'filed' || phase === 'open'
  return (
    <div className="flex items-center justify-center gap-3 sm:flex-wrap sm:gap-6">
      <div className="flex flex-col items-center gap-1">
        <motion.div initial={from({ x: -12, opacity: 0 })} animate={{ x: 0, opacity: 1 }} transition={ease(0, 0.4)}>
          <Note />
        </motion.div>
        <span className="text-[0.8125rem] text-muted-foreground">Sample</span>
      </div>
      <div className="flex flex-col items-start gap-2">
        {filed && (
          <motion.div className="flex flex-col items-start gap-1" initial={from({ opacity: 0, y: 6 })} animate={{ opacity: 1, y: 0 }} transition={ease(0.1)}>
            <span className="font-page text-lg font-medium">Grocery list</span>
            <TagList tags={['to do', 'shopping']} />
          </motion.div>
        )}
        <div className="w-44 rounded-[6px] sm:w-52 border border-border bg-card p-3">
          {read ? NOTE_LINES.map((l, i) => (
            <motion.span
              key={l}
              className="block font-page text-[0.9375rem] leading-[1.6]"
              initial={from({ opacity: 0, y: 6 })}
              animate={{ opacity: 1, y: 0 }}
              transition={ease(i * 0.04)}
            >
              {l}
            </motion.span>
          )) : (
            <div aria-hidden className="flex flex-col gap-2 py-1">
              {[88, 64, 76].map((w) => <span key={w} className="h-2.5 rounded-[3px] bg-muted" style={{ width: `${w}%` }} />)}
            </div>
          )}
        </div>
        {read && <WhereLabel where="cloud">Read in cloud</WhereLabel>}
        {filed && <WhereLabel where="device">Filed on device</WhereLabel>}
        {phase === 'open' && (
          <motion.button
            type="button"
            tabIndex={-1}
            aria-hidden
            className="rounded-[6px] border border-border bg-background px-3 py-1.5 text-[0.8125rem] font-medium"
            initial={from({ scale: 1 })}
            animate={{ scale: [1, 1.06, 1] }}
            transition={rm ? { duration: 0 } : { delay: 0.4, duration: 0.5 }}
          >
            Open
          </motion.button>
        )}
      </div>
    </div>
  )
}
