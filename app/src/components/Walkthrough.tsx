import { useEffect, useRef, useState } from 'react'
import Typewriter, { Marked } from '@/components/Typewriter'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Classes that lift the explained element above the blur overlay. Its own radius stays. */
export const LIFTED = 'relative z-50 bg-background ring-1 ring-border'

const matches = (q: string) => !!window.matchMedia?.(q)?.matches

/** Walkthrough state and keys: Tab/ArrowRight continue, Shift+Tab/ArrowLeft go back, Escape closes. */
/** onClose gets true only when the last step was typed and continued (or the caller passes true). */
export function useWalkthrough(count: number, onClose: (finished: boolean) => void) {
  const [step, setStep] = useState<number | null>(null)
  const [typed, setTyped] = useState(false)
  const open = useRef(false)
  const go = (n: number) => {
    open.current = true
    setTyped(false)
    setStep(n)
  }
  const start = () => go(0)
  const close = (finished = false) => {
    if (!open.current) return
    open.current = false
    setStep(null)
    onClose(finished)
  }
  // First continue finishes the text, the next one moves on, one on the last finished text closes.
  const cont = () => {
    if (step === null) return
    if (!typed) setTyped(true)
    else if (step === count - 1) close(true)
    else go(step + 1)
  }
  useEffect(() => {
    if (step === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault()
        if (e.shiftKey) { if (step > 0) go(step - 1) } else cont()
      } else if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') cont()
      else if (e.key === 'ArrowLeft' && step > 0) go(step - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return { step, typed, start, go, cont, close, setTyped }
}

export function WalkthroughOverlay({ onClick }: { onClick?: () => void }) {
  return <div aria-hidden="true" data-testid="walkthrough-overlay" onClick={onClick} className="fixed inset-0 z-40 bg-background/60 backdrop-blur-xl motion-safe:transition-opacity motion-safe:duration-300 starting:opacity-0" />
}

/** Caption, continue control and Skip. The caller places the overlay and decides where the caption sits. */
export function WalkthroughChrome({ step, count, captions, typed, onTyped, onContinue, onClose, captionClassName, finish, skippable = true }: {
  step: number
  count: number
  captions: string[]
  typed: boolean
  onTyped: () => void
  onContinue: () => void
  onClose: () => void
  captionClassName?: string
  /** Primary action shown once the last caption is typed. */
  finish?: { label: string; onClick: () => void }
  /** False hides Skip; Escape still closes. */
  skippable?: boolean
}) {
  const reduced = matches('(prefers-reduced-motion: reduce)')
  const coarse = matches('(pointer: coarse)')
  const cont = useRef<HTMLButtonElement>(null)
  const done = useRef<HTMLButtonElement>(null)
  const showFinish = !!finish && step === count - 1 && typed
  useEffect(() => cont.current?.focus(), [])
  useEffect(() => { if (showFinish) done.current?.focus() }, [showFinish])
  return (
    <>
      <div role="status" aria-live="polite" data-testid="walkthrough-caption" className={cn('z-50 mx-auto grid w-full max-w-3xl text-center font-page text-[1.5rem] leading-[1.35] text-foreground md:text-[1.875rem]', captionClassName)}>
        {captions.map((c, i) => <span key={i} aria-hidden className="invisible col-start-1 row-start-1"><Marked text={c} /></span>)}
        <div className="col-start-1 row-start-1 self-center">
          <Typewriter id={`more-${step}`} text={captions[step]} instant={reduced || typed} onDone={onTyped} />
        </div>
      </div>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {showFinish && <Button ref={done} className="pointer-events-auto h-11 rounded-full px-6 pointer-coarse:min-h-11" onClick={(e) => { e.stopPropagation(); finish.onClick() }}>{finish.label}</Button>}
        <button type="button" ref={cont} aria-describedby={`more-${step}`} onClick={(e) => { e.stopPropagation(); onContinue() }} className="pointer-events-auto min-h-11 rounded-sm px-2 text-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:animate-pulse">{`${coarse ? 'Tap' : 'Click or tab'} to ${step === count - 1 ? 'finish' : 'continue'}`}</button>
      </div>
      {skippable && <Button variant="outline" size="sm" aria-label="Close walkthrough" className="fixed top-3 right-3 z-[60] rounded-full bg-background pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={(e) => { e.stopPropagation(); onClose() }}>Skip</Button>}
    </>
  )
}
