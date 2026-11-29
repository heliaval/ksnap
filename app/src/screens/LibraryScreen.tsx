import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import AppHeader from '@/components/AppHeader'
import type { Account } from '@/components/AccountMenu'
import DebugStrip from '@/components/DebugStrip'
import DocGrid from '@/components/DocGrid'
import DocList from '@/components/DocList'
import LibraryBackground from '@/components/LibraryBackground'
import GroupSuggestion from '@/components/GroupSuggestion'
import mark from '@/assets/brand/ksnap-mark.svg'
import PaperObjects from '@/components/PaperObjects'
import PromptBar from '@/components/PromptBar'
import SampleNote, { type SamplePhase } from '@/components/walkthrough/SampleNote'
import WhereLabel from '@/components/WhereLabel'
import { LIFTED, useWalkthrough, WalkthroughChrome, WalkthroughOverlay } from '@/components/Walkthrough'
import { cn } from '@/lib/utils'
import { useLibraryView, type LibraryView } from '@/lib/libraryView'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { backfillThumb } from '@/data/thumb'
import { exampleQuery, noMatchQuery, searchFixture, suggestion } from '@/fixtures'
import type { ModelStatus } from '@/ai/status'
import type { Doc } from '@/lib/types'

export const LIBRARY_STEPS: { target: 'add' | 'sample' | 'status' | 'bar'; caption: string }[] = [
  { target: 'add', caption: 'Start here. The + button adds a photo of any page: homework, a receipt, a sticky note.' },
  { target: 'sample', caption: '{firebase}Firebase AI Logic sends the photo to {gemini}Gemini in the cloud, which reads every line, handwriting and math included.' },
  { target: 'sample', caption: 'Back on this device, {gemini}Gemini Nano names it, tags it, and suggests grouping pages that belong together.' },
  { target: 'sample', caption: 'Open a document to straighten the photo, fix any line, and save a clean PDF. Labels always say where AI ran.' },
  { target: 'status', caption: 'This line says where the model runs right now: on this device or in the cloud.' },
  { target: 'bar', caption: 'Ask for anything in plain words, like "receipts from last week". The results say where the search ran.' },
]
const CAPTIONS = LIBRARY_STEPS.map((s) => s.caption)

const EXAMPLES = ['receipts from last week over $30', 'my chemistry notes', 'anything about derivatives']

export type SearchPhase = 'idle' | 'searching' | 'results' | 'none'

const startQuery: Record<SearchPhase, string> = { idle: '', searching: exampleQuery, results: exampleQuery, none: noMatchQuery }

export type Hit = { id: string; why?: string }
type Where = 'device' | 'cloud'
type Suggestion = { into: string; pageNumber: number; source?: 'device' | 'cloud' }

/** Wireframes pass fixtures; the live library passes `runSearch`, `suggestions` and `onGroup`. */
export default function LibraryScreen({ docs, account, initialSearch = 'idle', suggestFor, runSearch, suggestions, onGroup, status, onAddFiles, walkthrough = false, onWalkthroughDone, uid }: {
  docs: Doc[]
  account?: Account
  initialSearch?: SearchPhase
  suggestFor?: string
  runSearch?: (q: string) => Promise<{ hits: Hit[]; source: Where }>
  suggestions?: Record<string, Suggestion>
  onGroup?: (docId: string, accept: boolean) => Promise<void> | void
  status?: ModelStatus | null
  onAddFiles?: (files: File[]) => void
  walkthrough?: boolean
  onWalkthroughDone?: () => void
  uid?: string
}) {
  const [phase, setPhase] = useState<SearchPhase>(initialSearch)
  const [query, setQuery] = useState(startQuery[initialSearch])
  const [handled, setHandled] = useState<string[]>([])
  const [pending, setPending] = useState<string[]>([])
  const [hits, setHits] = useState<Hit[]>(() => searchFixture(startQuery[initialSearch]))
  const [source, setSource] = useState<Where>('device')
  const run = useRef(0) // the latest search wins; unmount cancels the rest
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false; run.current++; clearTimeout(timer.current) } }, [])
  const root = useRef<HTMLDivElement>(null)
  const done = useRef(onWalkthroughDone)
  useEffect(() => { done.current = onWalkthroughDone })
  const { step, typed, start, cont, close, setTyped } = useWalkthrough(LIBRARY_STEPS.length, () => done.current?.())
  const walking = step !== null
  useEffect(() => { if (walkthrough) start() }, [walkthrough]) // eslint-disable-line react-hooks/exhaustive-deps
  const was = useRef(false)
  useEffect(() => {
    if (!walking && was.current) root.current?.querySelector<HTMLElement>('[aria-label="Find a document"]')?.focus()
    was.current = walking
  }, [walking])
  const target = step === null ? undefined : LIBRARY_STEPS[step].target
  // The sample note: arrives with skeleton lines, then reads once its caption has typed.
  const sample: SamplePhase | undefined = step === 1 ? (typed ? 'read' : 'arrive') : step === 2 ? 'filed' : step === 3 ? 'open' : undefined
  function finish(h: Hit[], where: Where) {
    setHits(h)
    setSource(where)
    setPhase(h.length ? 'results' : 'none')
  }
  function search(q: string) {
    const id = ++run.current
    clearTimeout(timer.current)
    setQuery(q)
    setPhase('searching')
    if (!runSearch) {
      timer.current = setTimeout(() => finish(searchFixture(q), 'device'), 900)
      return
    }
    runSearch(q).then(
      (r) => { if (id === run.current) finish(r.hits, r.source) },
      () => { if (id === run.current) { setPhase('idle'); toast.error('Search failed. Check your connection and try again.') } },
    )
  }
  const clear = () => { run.current++; clearTimeout(timer.current); setQuery(''); setPhase('idle') }
  const rows = phase === 'results'
    ? hits.flatMap((h) => { const d = docs.find((x) => x.id === h.id); return d ? [{ d, why: h.why }] : [] })
    : docs.map((d) => ({ d, why: undefined }))
  function below(id: string) {
    const s = suggestions?.[id] ?? (id === suggestFor ? suggestion : undefined)
    if (!s || handled.includes(id)) return undefined
    // The card stays, with its buttons disabled, until the change is saved; a failure keeps it and says so.
    const done = async (accept: boolean) => {
      setPending((p) => [...p, id])
      try {
        await onGroup?.(id, accept)
        if (alive.current) setHandled((h) => [...h, id])
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'That did not save. Try again.')
      } finally {
        if (alive.current) setPending((p) => p.filter((x) => x !== id))
      }
    }
    return <GroupSuggestion {...s} pending={pending.includes(id)} onAccept={() => void done(true)} onKeep={() => void done(false)} />
  }
  const { view, setView } = useLibraryView()
  const empty = docs.length === 0
  return (
    <div ref={root} className="min-h-screen" {...(walking && { role: 'dialog', 'aria-modal': true, 'aria-label': 'How the library works', onClick: cont })}>
      <LibraryBackground />
      <div inert={walking}>
      <AppHeader account={account} />
      <DebugStrip />
      <main className="mx-auto max-w-6xl px-4 pb-56 md:px-6 md:pb-10">
        <div className="relative mx-auto w-full max-w-[640px] pt-12 md:pt-20">
          <h1 className="pb-5 text-center font-page text-[1.375rem] font-semibold">What are you looking for?</h1>
          <div className={cn('fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] md:static md:z-auto md:border-0 md:bg-transparent md:p-0', walking && 'z-50 max-md:pb-[4.5rem] border-transparent bg-background/60 backdrop-blur-xl md:z-auto md:bg-transparent md:backdrop-blur-none')}>
            <PromptBar key={phase === 'idle' ? 'idle' : query} value={phase === 'idle' ? '' : query} busy={phase === 'searching'} status={status} onAddFiles={onAddFiles} onSearch={search} onClear={clear} walkTarget={target} />
          </div>
          {phase === 'idle' && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {EXAMPLES.map((e) => (
                <button key={e} type="button" onClick={() => search(e)} className="rounded-full border border-border px-3.5 py-2 text-[0.875rem] text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11">
                  {e}
                </button>
              ))}
            </div>
          )}
          {phase === 'idle' && <PaperObjects docs={docs} />}
          {sample && (
            <div data-walk="sample" data-active="true" className={cn(LIFTED, 'mx-auto mt-8 w-fit max-w-full rounded-[6px] p-4')}>
              <SampleNote phase={sample} />
            </div>
          )}
        </div>
            {phase === 'idle' ? (empty ? (
              <section className="pt-10 md:pt-14"><DocGrid docs={[]} /><p className="mt-6 text-center text-[0.9375rem] text-muted-foreground">Add a page with the + button.</p></section>
            ) : (
              <section className="pt-10 md:pt-14">
                <div className="flex items-center justify-between pb-3">
                  <h2 className="text-[0.9375rem] font-semibold">Your documents</h2>
                  <div className="flex gap-1.5">
                    {(['cards', 'list'] as LibraryView[]).map((v) => (
                      <Button key={v} variant="outline" aria-pressed={view === v} onClick={() => setView(v)} className="rounded-[6px] capitalize pointer-coarse:min-h-11 aria-pressed:bg-accent">{v === 'cards' ? 'Cards' : 'List'}</Button>
                    ))}
                  </div>
                </div>
                {view === 'cards' ? <DocGrid docs={docs} below={below} loadThumb={uid ? (d) => backfillThumb(uid, d) : undefined} scope={uid} /> : <DocList rows={rows} below={below} uid={uid} />}
              </section>
            )) : (
              <section className="mx-auto mt-8 w-full max-w-[640px]">
                <p data-testid="question" className="ml-auto w-fit max-w-[80%] rounded-2xl bg-secondary px-4 py-2.5 text-base break-words">{query}</p>
                <div className="mt-5 flex items-start gap-3">
                  <img src={mark} alt="" className="size-7 shrink-0" />
                  <div className="min-w-0 flex-1">
                    {phase !== 'none' && (
                      <p className="mb-1 flex min-h-7 items-center gap-2 text-[0.8125rem] text-muted-foreground">
                        {phase === 'results' && (
                          <>
                            <WhereLabel where={source}>{source === 'device' ? 'Searched on device' : 'Searched in the cloud'}</WhereLabel>
                            <span><span className="font-mono">{hits.length}</span> {hits.length === 1 ? 'match' : 'matches'}</span>
                          </>
                        )}
                      </p>
                    )}
                    <div className={phase === 'searching' ? 'border-t border-border' : ''} aria-busy={phase === 'searching'}>
                      {phase === 'searching' && [0, 1].map((i) => (
                        <div key={i} className="border-b border-border px-2 py-3.5" aria-label="Searching">
                          <Skeleton className="h-4 w-1/2" />
                          <Skeleton className="mt-2 h-3.5 w-1/3" />
                          <Skeleton className="mt-2 h-3.5 w-2/5" />
                        </div>
                      ))}
                      {phase === 'none' && (
                        <div className="pb-2">
                          <p className="text-[0.9375rem] leading-7">Nothing matches that. Try different words, or clear the search.</p>
                          <Button variant="outline" className="mt-3" onClick={clear}>Clear search</Button>
                        </div>
                      )}
                      {phase === 'results' && <DocList rows={rows} below={below} uid={uid} />}
                    </div>
                  </div>
                </div>
              </section>
            )}
      </main>
      </div>
      {walking && (
        <>
          <WalkthroughOverlay />
          <WalkthroughChrome step={step} count={LIBRARY_STEPS.length} captions={CAPTIONS} typed={typed} onTyped={() => setTyped(true)} onContinue={cont} onClose={close} captionClassName="fixed inset-x-0 top-[8vh] px-4 md:top-[9vh]" />
        </>
      )}
    </div>
  )
}
