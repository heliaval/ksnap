import { useState } from 'react'
import mark from '@/assets/brand/ksnap-mark.svg'
import wordmark from '@/assets/brand/ksnap-wordmark.svg'
import MicroSlats from '@/components/MicroSlats'
import SignInDialog, { type AuthActions } from '@/components/SignInDialog'
import { Button } from '@/components/ui/button'
import WhereLabel from '@/components/WhereLabel'

const steps = [
  { name: 'Snap', text: 'Photograph a page with your phone.' },
  { name: 'Read', text: 'Handwriting, cursive, and math are read in the cloud.', where: 'cloud' as const, label: 'In cloud' },
  { name: 'Finish', text: 'On your laptop, on-device AI names the document and fixes lines. Then edit and save a PDF.', where: 'device' as const, label: 'On device' },
]

const matches = (q: string) => !!window.matchMedia?.(q)?.matches

export default function HomeScreen({ actions, defaultOpen = false }: { actions: AuthActions; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  // Coarse pointers and reduced motion get static slats.
  const still = matches('(pointer: coarse)') || matches('(prefers-reduced-motion: reduce)')
  const toSteps = () => document.getElementById('steps')?.scrollIntoView({ behavior: matches('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth' })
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
        <header className="relative z-10 mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2 pointer-coarse:min-h-11">
            <img src={mark} alt="" className="h-5 w-auto" />
            <img src={wordmark} alt="kSnap" className="h-3 w-auto" />
          </div>
          <Button variant="ghost" className="rounded-full pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={() => setOpen(true)}>Sign in</Button>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-10 md:flex md:min-h-[calc(100svh-3.5rem)] md:flex-col md:justify-center md:px-6">
          <div className="mx-auto flex max-w-2xl flex-col items-center pt-16 text-center md:pt-0">
            <h1 className="font-page text-[2.25rem] leading-tight font-medium md:text-[3rem]">Snap!</h1>
            <p className="mt-4 max-w-xl font-page text-[1.125rem] leading-relaxed text-muted-foreground">
              Snap a picture of anything: homework, receipts, sticky notes, gift cards or passes. kSnap turns it into clean, typeset text in a layout that is easy to read, ready to edit, print or save as a PDF.
            </p>
            <p className="mt-3 max-w-lg font-sans text-[0.8125rem] leading-relaxed text-muted-foreground">
              Gemini reads the page in the cloud. Gemini Nano on your laptop names it, files it, groups related pages and fixes broken math, all on your device.
            </p>
            <div className="mt-8 flex gap-3">
              <div className="hidden md:block">{getStarted('h-11 rounded-full px-6')}</div>
              <Button variant="outline" className="h-11 rounded-full px-6" onClick={toSteps}>How it works</Button>
            </div>
          </div>

          <ol id="steps" className="mt-16 scroll-mt-6 grid rounded-md border border-border/60 bg-background/90 supports-[backdrop-filter]:bg-background/30 supports-[backdrop-filter]:backdrop-blur-md px-4 md:px-6 divide-y divide-border/60 md:mt-24 md:grid-cols-3 md:divide-x md:divide-y-0">
            {steps.map((s, i) => (
              <li key={s.name} className="py-5 md:px-6 md:first:pl-0 md:last:pr-0">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[0.8125rem] text-muted-foreground">{i + 1}</span>
                  <h2 className="text-base font-medium">{s.name}</h2>
                  {s.where && <WhereLabel where={s.where}>{s.label}</WhereLabel>}
                </div>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </main>

        <div className="fixed inset-x-0 bottom-0 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          {getStarted('h-12 w-full rounded-full')}
        </div>
      </div>
      <SignInDialog open={open} onOpenChange={setOpen} actions={actions} />
    </div>
  )
}
