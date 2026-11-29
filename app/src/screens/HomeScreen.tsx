import { useEffect, useRef, useState } from 'react'
import mark from '@/assets/brand/ksnap-mark.svg'
import wordmark from '@/assets/brand/ksnap-wordmark.svg'
import MicroSlats from '@/components/MicroSlats'
import Typewriter from '@/components/Typewriter'
import SignInDialog, { type AuthActions } from '@/components/SignInDialog'
import { Button } from '@/components/ui/button'
import WhereLabel from '@/components/WhereLabel'

const steps = [
  { name: 'Snap', text: 'Photograph a page with your phone.', more: 'Open kSnap on your phone and photograph a page. Homework, a receipt, a sticky note: anything on paper.' },
  { name: 'Read', text: 'Handwriting and math are read in the cloud.', more: 'The photo goes to Gemini in the cloud, which reads handwriting, cursive and math and sends back the text.', where: 'cloud' as const, label: 'In cloud' },
  { name: 'Finish', text: 'On-device AI names the document and fixes lines.', more: 'Back on your laptop, Gemini Nano runs on your device. It names the document, files it, groups related pages and repairs broken math. Then you edit, print or save a PDF.', where: 'device' as const, label: 'On device' },
]

const matches = (q: string) => !!window.matchMedia?.(q)?.matches

export default function HomeScreen({ actions, defaultOpen = false }: { actions: AuthActions; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  // Coarse pointers and reduced motion get static slats.
  const still = matches('(pointer: coarse)') || matches('(prefers-reduced-motion: reduce)')
  const reduced = matches('(prefers-reduced-motion: reduce)')
  const [walk, setWalk] = useState<number | null>(null)
  const [typed, setTyped] = useState(false)
  const walking = walk !== null
  const triggerRef = useRef<HTMLButtonElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const was = useRef(false)
  const go = (n: number) => {
    setTyped(false)
    setWalk(n)
  }
  const close = () => setWalk(null)

  // Auto-advance 1.5 s after the text finishes; never on the last step or with reduced motion.
  useEffect(() => {
    if (walk === null || !typed || reduced || walk >= steps.length - 1) return
    const id = setTimeout(() => go(walk + 1), 1500)
    return () => clearTimeout(id)
  }, [walk, typed, reduced])

  useEffect(() => {
    if (walk === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight' && walk < steps.length - 1) go(walk + 1)
      else if (e.key === 'ArrowLeft' && walk > 0) go(walk - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [walk])

  useEffect(() => {
    if (walk !== null) {
      document.querySelectorAll('#steps li')[walk]?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
      nextRef.current?.focus()
    } else if (was.current) triggerRef.current?.focus()
    was.current = walk !== null
  }, [walk, reduced])
  const getStarted = (cls: string) => (
    <Button className={cls} onClick={() => setOpen(true)}>Get started</Button>
  )

  return (
    <div className="min-h-svh pb-24 md:pb-0">
      <div aria-hidden="true" data-testid="home-grid" className="pointer-events-none fixed inset-0 -z-10">
        {/* color and glintColor mirror DESIGN.md palette #92 tokens (sage, mint) */}
        <MicroSlats
          preset="swell"
          color="#cdd8b5"
          glintColor="#e9ffe1"
          backgroundColor="transparent"
          slatWidth={12}
          slatHeight={34}
          gap={4}
          glint={0.7}
          contrast={still ? 2.8 : 2.3}
          fog={0.35}
          cursorStrength={1.6}
          cursorSize={60}
          roundness={0.75}
          swirl={0}
          lean={0}
          paused={still}
          interactive={!still}
          intro={!still}
        />
      </div>

      <div inert={open} data-testid="home-content">
        <header inert={walking} className="relative z-10 mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2 pointer-coarse:min-h-11">
            <img src={mark} alt="" className="h-5 w-auto" />
            <img src={wordmark} alt="kSnap" className="h-3 w-auto" />
          </div>
          <Button variant="ghost" className="rounded-full pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={() => setOpen(true)}>Sign in</Button>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-10 md:flex md:min-h-[calc(100svh-3.5rem)] md:flex-col md:justify-center md:px-6">
          <div inert={walking} data-testid="home-hero" className="mx-auto flex max-w-5xl flex-col items-center pt-16 text-center md:pt-0">
            <h1 className="font-page text-[2.25rem] leading-tight font-medium md:text-[3rem]">Snap!</h1>
            <p className="mt-4 font-page text-base leading-relaxed text-muted-foreground">
              <span className="block">Take a picture of anything: homework, receipts, sticky notes, gift cards or passes.</span>
              <span className="mt-1 block">kSnap turns it into clean, typeset text in a layout that is easy to read, ready to edit, print or save as a PDF.</span>
            </p>
            <div className="mt-8 flex gap-3">
              <div className="hidden md:block">{getStarted('h-11 rounded-full px-6')}</div>
              <Button ref={triggerRef} variant="outline" className="h-11 rounded-full px-6" onClick={() => go(0)}>How it works</Button>
            </div>
          </div>

          <ol id="steps" className={`mt-16 scroll-mt-6 grid rounded-md border border-border/60 bg-background/90 supports-[backdrop-filter]:bg-background/30 supports-[backdrop-filter]:backdrop-blur-md px-4 divide-y divide-border/60 md:mt-24 md:grid-cols-3 md:divide-x md:divide-y-0${walking ? ' relative z-50' : ''}`}>
            {steps.map((s, i) => (
              <li
                key={s.name}
                data-active={walking ? String(walk === i) : undefined}
                className={`py-4 md:px-4 md:py-5 md:first:pl-0 md:last:pr-0 motion-safe:transition-[filter,opacity] ${walking ? (walk === i ? 'rounded-md bg-background ring-1 ring-border px-3 md:first:pl-4 md:last:pr-4' : 'blur-[3px] opacity-60') : ''}`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[0.8125rem] text-muted-foreground">{i + 1}</span>
                  <h2 className="text-base font-medium">{s.name}</h2>
                  {s.where && <WhereLabel where={s.where}>{s.label}</WhereLabel>}
                </div>
                <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted-foreground">{s.text}</p>
                {walk === i && (
                  <div role="dialog" aria-modal="true" aria-label="How kSnap works">
                    <div role="status" aria-live="polite" className="mt-3 max-w-[60ch] rounded-md border border-border bg-card px-3 py-2.5 font-page text-base leading-relaxed text-foreground">
                      <Typewriter id={`more-${i}`} text={s.more} instant={reduced} onDone={() => setTyped(true)} />
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <Button variant="outline" size="sm" className="rounded-full pointer-coarse:min-h-11 pointer-coarse:min-w-11" disabled={i === 0} onClick={() => go(i - 1)}>Back</Button>
                      <Button ref={nextRef} aria-describedby={`more-${i}`} size="sm" className="rounded-full pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={() => (i === steps.length - 1 ? close() : go(i + 1))}>{i === steps.length - 1 ? 'Done' : 'Next'}</Button>
                      <Button variant="ghost" size="sm" aria-label="Close walkthrough" className="rounded-full pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={close}>Close</Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </main>

        <div inert={walking} data-testid="home-bottom-bar" className={`${walking ? 'hidden ' : ''}fixed inset-x-0 bottom-0 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden`}>
          {getStarted('h-12 w-full rounded-full')}
        </div>
      </div>
      {walking && <div aria-hidden="true" data-testid="walkthrough-overlay" onClick={close} className="fixed inset-0 z-40 bg-background/40 backdrop-blur-xl motion-safe:transition-opacity motion-safe:duration-300 starting:opacity-0" />}
      <SignInDialog open={open} onOpenChange={setOpen} actions={actions} />
    </div>
  )
}
