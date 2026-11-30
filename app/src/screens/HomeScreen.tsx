import { useEffect, useRef, useState } from 'react'
import mark from '@/assets/brand/ksnap-mark.svg'
import wordmark from '@/assets/brand/ksnap-wordmark.svg'
import MicroSlats from '@/components/MicroSlats'
import SignInDialog, { type AuthActions } from '@/components/SignInDialog'
import { Button } from '@/components/ui/button'
import SpecularButton from '@/components/ui/specular-button'
import WhereLabel from '@/components/WhereLabel'
import { readBgProfile } from '@/lib/bgProfile'
import { useWalkthrough, WalkthroughChrome, WalkthroughOverlay } from '@/components/Walkthrough'

const steps = [
  { name: 'Snap', text: 'Photograph a page with your phone.', more: 'kSnap is a {firebase}Firebase hybrid AI project for #BuildHybridAI. Photograph a page and Firebase AI Logic sends it to {gemini}Gemini in the cloud.' },
  { name: 'Read', text: 'Handwriting and math are read in the cloud.', more: '{gemini}Gemini parses the page in the cloud: it transcribes every line as written, turns math into LaTeX, labels each line, and finds the outline of the paper.', where: 'cloud' as const, label: 'In cloud' },
  { name: 'Finish', text: 'On-device AI names the document and fixes lines.', more: 'Back on your laptop, {gemini}Gemini Nano titles and files it on this device, with cloud fallback. The document is saved in {firebase}Firestore, ready to print.', where: 'device' as const, label: 'On device' },
]

const walkthroughSeenKey = 'ksnap:home-walkthrough-seen'
const matches = (q: string) => !!window.matchMedia?.(q)?.matches

export default function HomeScreen({ actions, defaultOpen = false, signedIn = false, onOpenLibrary }: { actions: AuthActions; defaultOpen?: boolean; signedIn?: boolean; onOpenLibrary?: () => void }) {
  const [open, setOpen] = useState(defaultOpen)
  // Reduced motion gets static slats; touch gets a slow ambient drift with no pointer input.
  const reduced = matches('(prefers-reduced-motion: reduce)')
  const coarse = matches('(pointer: coarse)')
  const still = coarse || reduced
  const bg = readBgProfile()
  const seenWalkthrough = useRef(false)
  const openingLibrary = useRef(false)
  const { step: walk, typed, start, cont, close, setTyped } = useWalkthrough(steps.length, () => {
    seenWalkthrough.current = true
    try {
      localStorage.setItem(walkthroughSeenKey, '1')
    } catch {
      // Keep the in-memory flag when browser storage is unavailable.
    }
    if (openingLibrary.current) {
      openingLibrary.current = false
      onOpenLibrary?.()
    }
  })
  const walking = walk !== null
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const was = useRef(false)

  useEffect(() => {
    if (walking) dialogRef.current?.scrollIntoView?.({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
    else if (was.current) triggerRef.current?.focus()
    was.current = walking
  }, [walking, reduced])
  const openSignIn = () => setOpen(true)
  const getStartedAction = () => {
    if (!signedIn) return openSignIn()
    if (!onOpenLibrary) return
    try {
      if (localStorage.getItem(walkthroughSeenKey) === '1') seenWalkthrough.current = true
    } catch {
      // The in-memory flag still applies for this visit.
    }
    if (seenWalkthrough.current) return onOpenLibrary()
    openingLibrary.current = true
    start()
  }
  const finishWalkthrough = () => {
    const openedForLibrary = openingLibrary.current
    close()
    if (openedForLibrary) return
    if (signedIn) onOpenLibrary?.()
    else openSignIn()
  }
  const getStarted = (cls: string) => (
    <Button className={cls} onClick={getStartedAction}>{signedIn ? 'Open library' : 'Get started'}</Button>
  )

  return (
    <div className="min-h-svh pb-24 md:pb-0">
      <div aria-hidden="true" data-testid="home-grid" className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh">
        {/* color and glintColor mirror DESIGN.md palette #92 tokens (sage, mint) */}
        <MicroSlats
          preset="swell"
          color="#cdd8b5"
          glintColor="#e9ffe1"
          backgroundColor="transparent"
          {...bg.slats}
          speed={bg.speed}
          maxDpr={bg.phone ? bg.dpr : undefined}
          glint={0.7}
          contrast={reduced ? 2.8 : 2.3}
          fog={0.35}
          cursorStrength={1.6}
          cursorSize={60}
          roundness={0.75}
          swirl={0}
          lean={0}
          paused={reduced}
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
          <Button variant="ghost" className="rounded-full pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={getStartedAction}>{signedIn ? 'Open library' : 'Sign in'}</Button>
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
              <SpecularButton ref={triggerRef} autoAnimate={coarse} onClick={start}>How it works</SpecularButton>
            </div>
          </div>

          <div ref={dialogRef} {...(walking && { role: 'dialog', 'aria-modal': true, 'aria-label': 'How kSnap works' })} onClick={walking ? cont : undefined} className="relative mt-16 md:mt-24">
            {walking && <WalkthroughChrome step={walk} count={steps.length} captions={steps.map((s) => s.more)} typed={typed} onTyped={() => setTyped(true)} onContinue={cont} onClose={close} finish={{ label: 'Continue', onClick: finishWalkthrough }} captionClassName="absolute inset-x-0 bottom-full mb-16 md:mb-24" />}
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
      {walking && <WalkthroughOverlay onClick={cont} />}
      {!signedIn && <SignInDialog open={open} onOpenChange={setOpen} actions={actions} />}
    </div>
  )
}
