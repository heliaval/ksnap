import { useEffect, useRef, useState } from 'react'
import mark from '@/assets/brand/ksnap-mark.svg'
import wordmark from '@/assets/brand/ksnap-wordmark.svg'
import MicroSlats from '@/components/MicroSlats'
import Typewriter, { Marked } from '@/components/Typewriter'
import SignInDialog, { type AuthActions } from '@/components/SignInDialog'
import { Button } from '@/components/ui/button'
import SpecularButton from '@/components/ui/specular-button'
import WhereLabel from '@/components/WhereLabel'

const steps = [
  { name: 'Snap', text: 'Photograph a page with your phone.', more: 'kSnap is a {firebase}Firebase hybrid AI project for #BuildHybridAI. Photograph a page and Firebase AI Logic sends it to {gemini}Gemini in the cloud.' },
  { name: 'Read', text: 'Handwriting and math are read in the cloud.', more: '{gemini}Gemini parses the page in the cloud: it transcribes every line as written, turns math into LaTeX, labels each line, and finds the outline of the paper.', where: 'cloud' as const, label: 'In cloud' },
  { name: 'Finish', text: 'On-device AI names the document and fixes lines.', more: 'Back on your laptop, {gemini}Gemini Nano titles and files it on this device, with cloud fallback. The document is saved in {firebase}Firestore, ready to print.', where: 'device' as const, label: 'On device' },
]

const matches = (q: string) => !!window.matchMedia?.(q)?.matches

export default function HomeScreen({ actions, defaultOpen = false, signedIn = false, onOpenLibrary, onTutorial }: { actions: AuthActions; defaultOpen?: boolean; signedIn?: boolean; onOpenLibrary?: () => void; onTutorial?: () => void }) {
  const [open, setOpen] = useState(defaultOpen)
  // Coarse pointers and reduced motion get static slats.
  const still = matches('(pointer: coarse)') || matches('(prefers-reduced-motion: reduce)')
  const reduced = matches('(prefers-reduced-motion: reduce)')
  const coarse = matches('(pointer: coarse)')
  const [walk, setWalk] = useState<number | null>(null)
  const [typed, setTyped] = useState(false)
  const walking = walk !== null
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const contRef = useRef<HTMLButtonElement>(null)
  const was = useRef(false)
  const last = steps.length - 1
  const go = (n: number) => {
    setTyped(false)
    setWalk(n)
  }
  const close = () => setWalk(null)
  // First click finishes the text, the next one moves on, a click on the last finished text closes.
  const cont = () => {
    if (walk === null) return
    if (!typed) setTyped(true)
    else if (walk === last) close()
    else go(walk + 1)
  }

  useEffect(() => {
    if (walk === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault()
        if (e.shiftKey) { if (walk > 0) go(walk - 1) } else cont()
      } else if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') cont()
      else if (e.key === 'ArrowLeft' && walk > 0) go(walk - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (walking) {
      dialogRef.current?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
      contRef.current?.focus()
    } else if (was.current) triggerRef.current?.focus()
    was.current = walking
  }, [walking, reduced])
  const getStarted = (cls: string) => (
    <Button className={cls} onClick={signedIn ? onOpenLibrary : () => setOpen(true)}>{signedIn ? 'Open library' : 'Get started'}</Button>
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
          <a href="/" aria-label="kSnap, home" onClick={(e) => { e.preventDefault(); window.scrollTo?.({ top: 0 }) }} className="flex items-center gap-2 pointer-coarse:min-h-11">
            <img src={mark} alt="" className="h-5 w-auto" />
            <img src={wordmark} alt="" className="h-3 w-auto" />
          </a>
          <Button variant="ghost" className="rounded-full pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={signedIn ? onOpenLibrary : () => setOpen(true)}>{signedIn ? 'Open library' : 'Sign in'}</Button>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-10 md:flex md:min-h-[calc(100svh-3.5rem)] md:flex-col md:justify-center md:px-6">
          <div inert={walking} data-testid="home-hero" className={`mx-auto flex max-w-5xl flex-col items-center pt-16 text-center motion-safe:transition-opacity md:pt-0${walking ? ' opacity-0' : ''}`}>
            <h1 className="font-page text-[2.25rem] leading-tight font-medium md:text-[3rem]">Snap!</h1>
            <p className="mt-4 font-page text-base leading-relaxed text-muted-foreground">
              <span className="block">Take a picture of anything: homework, receipts, sticky notes, gift cards or passes.</span>
              <span className="mt-1 block">kSnap turns it into clean, typeset text in a layout that is easy to read, ready to edit, print or save as a PDF.</span>
            </p>
            <div className="mt-8 flex gap-3">
              <div className="hidden md:block">{getStarted('h-11 rounded-full px-6')}</div>
              {/* Edge light circles by itself on touch screens, where there is no cursor to follow. */}
              <SpecularButton ref={triggerRef} autoAnimate={coarse} onClick={signedIn && onTutorial ? onTutorial : () => go(0)}>How it works</SpecularButton>
            </div>
          </div>

          <div ref={dialogRef} {...(walking && { role: 'dialog', 'aria-modal': true, 'aria-label': 'How kSnap works' })} onClick={walking ? cont : undefined} className="relative mt-16 md:mt-24">
            {walking && (
              <>
                <div role="status" aria-live="polite" data-testid="walkthrough-caption" className="absolute inset-x-0 bottom-full z-50 mx-auto mb-16 grid w-full max-w-3xl text-center font-page text-[1.5rem] leading-[1.35] text-foreground md:mb-24 md:text-[1.875rem]">
                  {steps.map((s) => <span key={s.name} aria-hidden className="invisible col-start-1 row-start-1"><Marked text={s.more} /></span>)}
                  <div className="col-start-1 row-start-1 self-center">
                    <Typewriter id={`more-${walk}`} text={steps[walk].more} instant={reduced || typed} onDone={() => setTyped(true)} />
                  </div>
                </div>
                <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <button type="button" ref={contRef} aria-describedby={`more-${walk}`} className="pointer-events-auto min-h-11 rounded-sm px-2 text-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:animate-pulse">{`${coarse ? 'Tap' : 'Click or tab'} to ${walk === last ? 'finish' : 'continue'}`}</button>
                </div>
                <Button variant="outline" size="sm" aria-label="Close walkthrough" className="fixed top-3 right-3 z-[60] rounded-full bg-background pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={(e) => { e.stopPropagation(); close() }}>Skip</Button>
              </>
            )}
            <ol id="steps" className={`grid rounded-md border border-border/60 bg-background/90 supports-[backdrop-filter]:bg-background/30 supports-[backdrop-filter]:backdrop-blur-md divide-y divide-border/60 md:grid-cols-3 md:divide-x md:divide-y-0${walking ? ' relative z-50' : ''}`}>
              {steps.map((s, i) => (
                <li
                  key={s.name}
                  data-active={walking ? String(walk === i) : undefined}
                  className={`p-4 md:py-5 motion-safe:transition-[filter,opacity] ${walking ? (walk === i ? 'relative z-10 rounded-md bg-background ring-1 ring-inset ring-border' : 'blur-[3px] opacity-60') : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[0.8125rem] text-muted-foreground">{i + 1}</span>
                    <h2 className="text-base font-medium">{s.name}</h2>
                    {s.where && <WhereLabel where={s.where}>{s.label}</WhereLabel>}
                  </div>
                  <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted-foreground">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </main>

        <div inert={walking} data-testid="home-bottom-bar" className={`${walking ? 'hidden ' : ''}fixed inset-x-0 bottom-0 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden`}>
          {getStarted('h-12 w-full rounded-full')}
        </div>
      </div>
      {walking && <div aria-hidden="true" data-testid="walkthrough-overlay" onClick={cont} className="fixed inset-0 z-40 bg-background/60 backdrop-blur-xl motion-safe:transition-opacity motion-safe:duration-300 starting:opacity-0" />}
      {!signedIn && <SignInDialog open={open} onOpenChange={setOpen} actions={actions} />}
    </div>
  )
}
