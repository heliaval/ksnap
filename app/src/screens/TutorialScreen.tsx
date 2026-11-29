import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import Stage from '@/components/tutorial/Stage'

export const STEPS: { heading: string; body: string }[] = [
  { heading: 'Snap a page', body: 'Add a photo or file with the plus button, or use the camera on your phone.' },
  { heading: 'Read in the cloud', body: 'Gemini, through Firebase AI Logic, reads every line, printed or handwritten.' },
  { heading: 'Straightened on your device', body: 'The photo is squared up on your device. Switch to Original any time.' },
  { heading: 'Fix any line', body: "Every line is editable. Math that won't render gets a Fix LaTeX button." },
  { heading: 'Filed for you', body: 'On-device AI names the document, adds tags, and suggests grouping pages that belong together.' },
  { heading: 'Find it, print it', body: 'Ask the library in plain words. Export saves a clean PDF. Labels always say where AI ran.' },
]

export default function TutorialScreen({ onDone, initialStep = 0 }: { onDone: () => void; initialStep?: number }) {
  const [step, setStep] = useState(Math.min(Math.max(initialStep, 0), STEPS.length - 1))
  const last = step === STEPS.length - 1
  const next = useRef<HTMLButtonElement>(null)

  const go = (d: 1 | -1) => setStep((s) => Math.min(Math.max(s + d, 0), STEPS.length - 1))

  useEffect(() => next.current?.focus(), [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Escape') onDone()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone])

  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 pt-4 pb-28 md:px-8 md:pb-10">
      <div className="flex justify-end">
        <Button variant="ghost" onClick={onDone}>Skip</Button>
      </div>
      <div className="grid flex-1 items-center gap-6 md:grid-cols-12 md:gap-12">
        <div className="md:col-span-7">
          {/* key restarts the scene's motion on every step */}
          <Stage key={step} step={step} />
        </div>
        <section className="flex flex-col gap-5 md:col-span-5 md:pr-4">
          <span className="font-mono text-[0.8125rem] text-muted-foreground tabular-nums">{step + 1} of {STEPS.length}</span>
          <div aria-live="polite" className="flex flex-col gap-3">
            <h1 className="text-[1.75rem] leading-[1.15] font-bold">{STEPS[step].heading}</h1>
            <p className="max-w-[28rem] font-page text-[1.125rem] leading-[1.55] text-muted-foreground">{STEPS[step].body}</p>
          </div>
          <div className="fixed inset-x-0 bottom-0 z-20 flex gap-3 border-t border-border bg-card px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] md:static md:z-auto md:border-0 md:bg-transparent md:p-0">
            <Button variant="outline" size="lg" className="flex-1 md:flex-none" disabled={step === 0} onClick={() => go(-1)}>Back</Button>
            <Button ref={next} size="lg" className="flex-1 md:flex-none" onClick={() => (last ? onDone() : go(1))}>
              {last ? 'Open my library' : 'Next'}
            </Button>
          </div>
        </section>
      </div>
    </main>
  )
}
