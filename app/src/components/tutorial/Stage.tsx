import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import Typewriter from '@/components/Typewriter'
import TagList from '@/components/TagList'
import WhereLabel from '@/components/WhereLabel'
import { tutorialAsset } from './assets'
import { cn } from '@/lib/utils'

const NOTE_LINES = ['Call the dentist', 'Milk, eggs, rice', 'x/2 + 1 = 5']

/** The one sticky note: the dropped-in artwork when it exists, else a square in the accent colour. */
function Note({ small, className }: { small?: boolean; className?: string }) {
  const src = tutorialAsset('sticky-note.svg')
  const size = small ? 'size-11' : 'size-40 sm:size-44'
  if (src) return <img src={src} alt="" className={cn(size, 'object-contain', className)} />
  return (
    <div
      data-testid="note-placeholder"
      className={cn('flex shrink-0 flex-col justify-center rounded-[6px] border border-border bg-accent text-accent-foreground', size, small ? 'gap-[3px] px-1.5' : 'gap-2 px-4', className)}
    >
      {NOTE_LINES.map((l) =>
        small ? <span key={l} className="h-[3px] rounded-full bg-border" /> : <span key={l} className="font-page text-[0.9375rem] leading-tight">{l}</span>,
      )}
    </div>
  )
}

function Sheet({ children }: { children: ReactNode }) {
  return <div className="w-52 rounded-[6px] border border-border bg-card p-3">{children}</div>
}

const Line = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn('block font-page text-[0.9375rem] leading-[1.6]', className)}>{children}</span>
)

/** Printer icon, drawn inline: the project has no icon library. */
const PrintIcon = (props: React.ComponentProps<typeof motion.svg>) => (
  <motion.svg
    aria-hidden
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" />
  </motion.svg>
)

export default function Stage({ step }: { step: number }) {
  const rm = !!useReducedMotion()
  // Reduced motion shows the final frame: no initial state and zero duration.
  const from = <T extends object>(v: T) => (rm ? false : v)
  const ease = (delay = 0, duration = 0.35) => (rm ? { duration: 0 } : { delay, duration, ease: [0.22, 1, 0.36, 1] as const })
  const fade = (delay: number) => ({ initial: from({ opacity: 0 }), animate: { opacity: 1 }, transition: ease(delay, 0.3) })
  // The fix line swaps from the broken text to the rendered one at 60 to 72% of 1.8s.
  const swap = { duration: rm ? 0 : 1.8, times: [0, 0.6, 0.72] }

  const scene = [
    // 1: the note slides into the camera frame, the frame blinks once
    <motion.div
      key="snap"
      data-testid="camera-frame"
      className="overflow-hidden rounded-[6px] border-2 border-foreground p-3"
      initial={from({ opacity: 1 })}
      animate={{ opacity: [1, 1, 0.15, 1] }}
      transition={rm ? { duration: 0 } : { delay: 0.6, duration: 0.4, times: [0, 0.05, 0.4, 1] }}
    >
      <motion.div initial={from({ x: -96, opacity: 0 })} animate={{ x: 0, opacity: 1 }} transition={ease(0, 0.5)}>
        <Note />
      </motion.div>
    </motion.div>,

    // 2: skeleton lines, then three lines rise 6px with a 40ms stagger
    <div key="read" className="flex flex-wrap items-center justify-center gap-6">
      <Note />
      <div className="flex flex-col items-start gap-2">
        <Sheet>
          <div className="relative">
            {!rm && (
              <motion.div
                aria-hidden
                className="absolute inset-0 flex flex-col justify-around"
                animate={{ opacity: 0 }}
                transition={{ delay: 1, duration: 0.2 }}
              >
                {[88, 64, 76].map((w) => <span key={w} className="h-2.5 rounded-[3px] bg-muted" style={{ width: `${w}%` }} />)}
              </motion.div>
            )}
            {NOTE_LINES.map((l, i) => (
              <motion.div
                key={l}
                initial={from({ opacity: 0, y: 6 })}
                animate={{ opacity: 1, y: 0 }}
                transition={ease(1.1 + i * 0.04, 0.3)}
              >
                <Line>{l}</Line>
              </motion.div>
            ))}
          </div>
        </Sheet>
        <WhereLabel where="cloud">Read in cloud</WhereLabel>
      </div>
    </div>,

    // 3: the note rotates from about 8deg to flat, with the Straightened / Original pair under it
    <div key="straight" className="flex flex-col items-center gap-5">
      <motion.div initial={from({ rotate: 8 })} animate={{ rotate: 0 }} transition={ease(0.2, 0.7)}>
        <Note />
      </motion.div>
      <div className="flex gap-2" aria-hidden>
        <span className="rounded-[6px] bg-primary px-3 py-1.5 text-[0.8125rem] font-medium text-primary-foreground">Straightened</span>
        <span className="rounded-[6px] border border-border bg-background px-3 py-1.5 text-[0.8125rem] font-medium">Original</span>
      </div>
    </div>,

    // 4: one line shows in the destructive colour with Fix LaTeX, then renders
    <div key="fix" className="flex flex-wrap items-center justify-center gap-6">
      <Note />
      <div className="flex flex-col items-start gap-2">
        <Sheet>
          <Line>{NOTE_LINES[0]}</Line>
          <Line>{NOTE_LINES[1]}</Line>
          <span className="grid">
            {!rm && (
              <motion.span
                aria-hidden
                className="col-start-1 row-start-1 flex items-center justify-between gap-2"
                animate={{ opacity: [1, 1, 0] }}
                transition={swap}
              >
                <Line className="text-destructive">{'\frac{x}{2} + 1 = 5'}</Line>
                <span className="rounded-[6px] border border-destructive px-1.5 text-[0.8125rem] leading-5 font-medium text-destructive">Fix LaTeX</span>
              </motion.span>
            )}
            <motion.span
              className="col-start-1 row-start-1"
              initial={from({ opacity: 0 })}
              animate={{ opacity: [0, 0, 1] }}
              transition={swap}
            >
              <Line>x/2 + 1 = 5</Line>
            </motion.span>
          </span>
        </Sheet>
        <motion.span {...fade(1.4)}>
          <WhereLabel where="device">Fixed on device</WhereLabel>
        </motion.span>
      </div>
    </div>,

    // 5: title and two tags appear above the note
    <div key="file" className="flex flex-col items-center gap-4">
      <motion.div
        className="flex flex-col items-center gap-2"
        initial={from({ opacity: 0, y: 6 })}
        animate={{ opacity: 1, y: 0 }}
        transition={ease(0.3)}
      >
        <span className="font-page text-lg font-medium">Errands and algebra</span>
        <TagList tags={['to do', 'math']} />
      </motion.div>
      <Note />
      <motion.span {...fade(0.7)}>
        <WhereLabel where="device">Filed on device</WhereLabel>
      </motion.span>
    </div>,

    // 6: the prompt bar types a question, the note's row highlights, then a print icon
    <div key="find" className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex min-h-11 items-center rounded-[6px] border border-border bg-background px-3 font-page text-[0.9375rem]">
        <Typewriter text="where is my algebra note" instant={rm} speed={30} />
      </div>
      <motion.div
        className="flex items-center gap-3 rounded-[6px] border bg-card p-2"
        initial={from({ borderColor: 'var(--border)' })}
        animate={{ borderColor: 'var(--primary)' }}
        transition={ease(1.3, 0.3)}
      >
        <Note small />
        <div className="min-w-0 flex-1">
          <span className="block truncate font-page text-[0.9375rem] font-medium">Errands and algebra</span>
          <TagList tags={['to do', 'math']} />
        </div>
        <PrintIcon className="size-5 shrink-0 text-primary" {...fade(1.8)} />
      </motion.div>
    </div>,
  ]

  return (
    <div
      data-testid="stage"
      className="flex min-h-[22rem] items-center justify-center overflow-hidden rounded-[6px] border border-border bg-muted p-6 md:min-h-[28rem]"
    >
      {scene[step]}
    </div>
  )
}
