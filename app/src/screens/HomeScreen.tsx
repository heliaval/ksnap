import { useState } from 'react'
import mark from '@/assets/brand/ksnap-mark.svg'
import wordmark from '@/assets/brand/ksnap-wordmark.svg'
import CursorGrid from '@/components/CursorGrid'
import LineView from '@/components/LineView'
import SignInDialog, { type AuthActions } from '@/components/SignInDialog'
import { Button } from '@/components/ui/button'
import WhereLabel from '@/components/WhereLabel'
import { chemLines } from '@/fixtures'

const steps = [
  { name: 'Snap', text: 'Photograph a page with your phone.' },
  { name: 'Read', text: 'Handwriting, cursive, and math are read in the cloud.', where: 'cloud' as const, label: 'In cloud' },
  { name: 'Finish', text: 'On your laptop, on-device AI names the document and fixes lines. Then edit and save a PDF.', where: 'device' as const, label: 'On device' },
]

// Labels 15, 16, 17: three distinct numbers.
const sampleLines = [0, 4, 6].map((i) => chemLines[i])

const matches = (q: string) => !!window.matchMedia?.(q)?.matches

export default function HomeScreen({ actions, defaultOpen = false }: { actions: AuthActions; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  // Coarse pointers and reduced motion get the static grid: no lit cells.
  const still = matches('(pointer: coarse)') || matches('(prefers-reduced-motion: reduce)')
  const getStarted = (cls: string) => (
    <Button className={cls} onClick={() => setOpen(true)}>Get started</Button>
  )

  return (
    <div className="min-h-svh pb-24 md:pb-0">
      <div aria-hidden="true" data-testid="home-grid" className="pointer-events-none fixed inset-0 -z-10">
        {/* gridColor mirrors --foreground (#1b2117) and color mirrors --primary (#2f4a2e) */}
        <CursorGrid
          cellSize={40}
          gridColor="#1b2117"
          gridOpacity={0.06}
          color="#2f4a2e"
          maxOpacity={still ? 0 : 0.35}
          fillOpacity={still ? 0 : 0.06}
          radius={120}
          spotlight={0}
          clickPulse={false}
          ambient={0}
          intro={false}
          edgeFade={0.15}
          dpr={Math.min(window.devicePixelRatio || 1, 1.5)}
        />
      </div>

      <div inert={open} data-testid="home-content">
        <header className="relative z-10 mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2 pointer-coarse:min-h-11">
            <img src={mark} alt="" className="h-5 w-auto" />
            <img src={wordmark} alt="kSnap" className="h-3 w-auto" />
          </div>
          <Button variant="ghost" className="pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={() => setOpen(true)}>Sign in</Button>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-10 md:px-6">
          <div className="grid items-center gap-8 pt-6 md:grid-cols-12 md:gap-10 md:pt-14">
            <div className="md:col-span-5">
              <h1 className="font-page text-[1.75rem] leading-tight font-medium md:text-[2.25rem]">Paper pages, typed up.</h1>
              <p className="mt-4 font-page text-[1.125rem] leading-relaxed text-muted-foreground">
                Photograph a paper page on your phone. The text appears on your laptop, ready to edit and save as a PDF.
              </p>
              <div className="mt-8 hidden md:block">{getStarted('h-11 px-6')}</div>
            </div>

            <div className="md:col-span-7 md:pb-10">
              <div className="relative">
                <img src="/fixtures/chem.jpg" alt="A photographed chemistry worksheet with handwritten answers" className="aspect-[4/3] w-full rounded-[6px] border border-border bg-card object-cover object-top lg:aspect-[5/4] lg:w-[78%]" />
                {/* Sample lines for show: inert so they can't be edited or focused. */}
                <div inert data-testid="home-sample" className="mt-4 rounded-[6px] [&_button]:hidden border border-border bg-card px-3 py-2 lg:absolute lg:right-0 lg:bottom-[-2.5rem] lg:mt-0 lg:max-h-[18rem] lg:w-[68%] lg:overflow-hidden">
                  {sampleLines.map((line, i) => <LineView key={i} line={line} />)}
                </div>
              </div>
            </div>
          </div>

          <ol className="mt-16 grid divide-y divide-border border-y border-border md:mt-24 md:grid-cols-3 md:divide-x md:divide-y-0">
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
          {getStarted('h-12 w-full')}
      </div>
      </div>
      <SignInDialog open={open} onOpenChange={setOpen} actions={actions} />
    </div>
  )
}
