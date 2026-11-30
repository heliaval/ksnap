import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import TagList from '@/components/TagList'
import WhereLabel from '@/components/WhereLabel'
import { tutorialAsset } from '@/components/tutorial/assets'
import { PAPER_TINT } from '@/lib/paper'
import { NOTE_QUAD, READ_LINES } from '@/lib/tutorialSample'

export type SamplePhase = 'drop' | 'arrive' | 'read' | 'filed' | 'open'

const EASE = [0.22, 1, 0.36, 1] as const
const photo = () => tutorialAsset('sticky-note.jpg')
const original = () => tutorialAsset('sticky-note-original.jpg') ?? photo()

const xs = [0, 2, 4, 6].map(i => NOTE_QUAD[i])
const ys = [1, 3, 5, 7].map(i => NOTE_QUAD[i])
const box = { left: Math.min(...xs) / 10, top: Math.min(...ys) / 10, width: (Math.max(...xs) - Math.min(...xs)) / 10, height: (Math.max(...ys) - Math.min(...ys)) / 10 }
const points = [0, 2, 4, 6].map(i => `${NOTE_QUAD[i]},${NOTE_QUAD[i + 1]}`).join(' ')

/** Step 1 as shown to the user: the untouched photo, the note outlined, everything else whitened, the flat note fading in (~2.4 s, then SampleNote swaps in the face). */
function Correction() {
  const t = (delay: number, duration: number) => ({ delay, duration, ease: EASE })
  return (
    <div data-testid="note-correction" className="absolute top-0 left-0 z-10 aspect-[3/4] w-60 overflow-hidden rounded-[6px] border border-border bg-background sm:w-72">
      <img src={original()} alt="" className="block size-full object-cover" />
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
        <motion.path d={`M0 0H1000V1000H0Z M${points.replace(/ /g, ' L')} Z`} fillRule="evenodd" className="fill-background" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t(1.1, 0.6)} />
        <motion.polygon points={points} fill="none" className="stroke-foreground" strokeWidth={2} vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={t(0.3, 0.8)} />
      </svg>
      <motion.img layoutId="tutorial-sample" src={photo()} alt="" className="absolute object-cover" style={{ left: `${box.left}%`, top: `${box.top}%`, width: `${box.width}%`, height: `${box.height}%` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t(1.7, 0.5)} />
    </div>
  )
}

/** Step 0: the photo glides from above-right of + into it and shrinks away. No pointer or hand. */
function Drop() {
  const rm = !!useReducedMotion()
  // Placed on + after commit, once the tour has lifted the bar into its final spot.
  const place = (img: HTMLImageElement | null) => {
    const r = img && document.querySelector('[data-walk="add"]')?.getBoundingClientRect()
    if (!img) return
    img.hidden = !r
    if (r) Object.assign(img.style, { left: `${r.left + r.width / 2 - 48}px`, top: `${r.top + r.height / 2 - 48}px` })
  }
  const end = { x: 0, y: 0, rotate: 0, scale: 0.15, opacity: 0 }
  return (
    <motion.img
      ref={place}
      data-testid="note-drop"
      aria-hidden="true"
      alt=""
      src={original()}
      className="pointer-events-none fixed z-[60] size-24 rounded-[6px] border border-border object-cover"
      initial={rm ? end : { x: 140, y: -140, rotate: -8, scale: 1, opacity: 1 }}
      animate={rm ? end : { x: 0, y: 0, rotate: 0, scale: 0.15, opacity: [1, 1, 0] }}
      transition={rm ? { duration: 0 } : { delay: 0.5, duration: 1.1, ease: EASE, opacity: { delay: 0.5, duration: 1.1, times: [0, 0.75, 1] } }}
    />
  )
}

/** The sticky note the Library tour adds, one phase at a time. Reduced motion renders each phase's end state. */
export default function SampleNote({ phase }: { phase: SamplePhase }) {
  const rm = !!useReducedMotion()
  const [flat, setFlat] = useState(rm)
  useEffect(() => {
    if (phase !== 'arrive' || rm) return
    const t = setTimeout(() => setFlat(true), 2400)
    return () => clearTimeout(t)
  }, [phase, rm])
  if (phase === 'drop') return <Drop />
  const corrected = flat || phase !== 'arrive'
  const from = <T extends object>(v: T) => (rm ? false : v)
  const ease = (delay = 0, duration = 0.3) => (rm ? { duration: 0 } : { delay, duration, ease: EASE })
  const read = phase !== 'arrive'
  const filed = phase === 'filed' || phase === 'open'
  return (
    <div data-testid="note-stage" className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3 sm:items-center sm:gap-x-6">
      {/* Same frame as DocCard's sticky face: fine border, 3px offset edge, green paper. */}
      <div className='relative isolate shrink-0 before:pointer-events-none before:absolute before:inset-0 before:translate-0.75 before:rounded-[6px] before:border before:border-border before:content-[""]' style={{ perspective: 800 }}>
        {!corrected && <Correction />}
        <div className="relative isolate flex size-24 flex-col overflow-hidden rounded-[6px] border border-border p-2.5 sm:size-48" style={{ backgroundColor: PAPER_TINT.green }}>
          <motion.img
            layoutId="tutorial-sample"
            src={photo()}
            alt=""
            className="block size-full min-h-0 rounded-[6px] object-cover"
            initial={from({ rotateX: 18, rotate: -6, scale: 0.9 })}
            animate={{ rotateX: 0, rotate: 0, scale: 1 }}
            transition={ease(0.1, 0.7)}
          />
          <span className="absolute top-1.5 right-1.5 z-20 sm:top-3 sm:right-3 rounded-[6px] bg-background px-2 py-0.5 text-[0.6875rem] text-muted-foreground">Sample</span>
        </div>
      </div>
      {/* Phones: its children join the grid under the photo. sm+: one column centred on the photo. */}
      <div className="max-sm:contents sm:flex sm:flex-col sm:gap-2">
        {filed && (
          <motion.div className="flex flex-col items-start gap-1 self-center sm:self-start" initial={from({ opacity: 0, y: 6 })} animate={{ opacity: 1, y: 0 }} transition={ease(0.1)}>
            <span className="font-page text-lg font-medium">Integral equation</span>
            <TagList tags={['math', 'calculus']} />
          </motion.div>
        )}
        <div className="col-span-2 w-60 rounded-[6px] border border-border bg-card p-3 sm:w-72">
          {read ? READ_LINES.map((l, i) => (
            <motion.span
              key={l}
              className="block font-page text-[0.9375rem] leading-[1.6] break-words"
              initial={from({ opacity: 0, y: 6 })}
              animate={{ opacity: 1, y: 0 }}
              transition={ease(i * 0.12)}
            >
              {l}
            </motion.span>
          )) : (
            <div aria-hidden className="flex flex-col gap-2 py-1">
              {[40, 88, 52, 72, 44, 64, 36].map((w, i) => <span key={i} className="h-2.5 rounded-[3px] bg-muted" style={{ width: `${w}%` }} />)}
            </div>
          )}
        </div>
        <div className="col-span-2 flex flex-wrap items-center gap-2 sm:flex-col sm:items-start">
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
    </div>
  )
}
