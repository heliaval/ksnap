import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from 'motion/react'
import { toast } from 'sonner'
import { PlusIcon } from '@phosphor-icons/react'
import AppHeader from '@/components/AppHeader'
import type { Account } from '@/components/AccountMenu'
import DebugStrip from '@/components/DebugStrip'
import { calendarLink, CalendarMenuItems } from '@/components/CalendarButton'
import DeleteDocumentAction from '@/components/DeleteDocumentAction'
import DocGrid from '@/components/DocGrid'
import DocList from '@/components/DocList'
import ScanViewer from '@/components/ScanViewer'
import LibraryBackground from '@/components/LibraryBackground'
import GroupSuggestion from '@/components/GroupSuggestion'
import mark from '@/assets/brand/ksnap-mark.svg'
import PromptBar from '@/components/PromptBar'
import SampleNote, { type SamplePhase } from '@/components/walkthrough/SampleNote'
import WhereLabel from '@/components/WhereLabel'
import { LIFTED, useWalkthrough, WalkthroughChrome, WalkthroughOverlay } from '@/components/Walkthrough'
import { cn } from '@/lib/utils'
import { useLibraryView, type LibraryView } from '@/lib/libraryView'
import { formSample, readSample, sampleDoc } from '@/lib/tutorialSample'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { backfillThumb } from '@/data/thumb'
import { exampleQuery, noMatchQuery, searchFixture, suggestion } from '@/fixtures'
import type { ModelStatus } from '@/ai/status'
import type { Doc, Page } from '@/lib/types'

export const LIBRARY_STEPS: { target: 'add' | 'sample' | 'status' | 'bar'; caption: string }[] = [
  { target: 'add', caption: 'Start here. The + button adds a photo of any page: homework, a receipt, a sticky note.' },
  { target: 'sample', caption: '{firebase}Firebase AI Logic sends the photo to {gemini}Gemini in the cloud, which reads every line, handwriting and math included.' },
  { target: 'sample', caption: 'Back on this device, {gemini}Gemini Nano names it, tags it, and suggests grouping pages that belong together.' },
  { target: 'sample', caption: 'Open a document to straighten the photo, fix any line, and save a clean PDF. Labels always say where AI ran.' },
  { target: 'status', caption: 'This line says where the model runs right now: on this device or in the cloud.' },
  { target: 'bar', caption: 'Ask for anything in plain words, like "receipts from last week". The results say where the search ran.' },
]
const CAPTIONS = LIBRARY_STEPS.map((s) => s.caption)

export type SearchPhase = 'idle' | 'searching' | 'results' | 'none'

const startQuery: Record<SearchPhase, string> = { idle: '', searching: exampleQuery, results: exampleQuery, none: noMatchQuery }

export type Hit = { id: string; why?: string }
type Where = 'device' | 'cloud' | 'keywords'
type Suggestion = { into: string; pageNumber: number; source?: 'device' | 'cloud' }

// Wireframes have no store: one empty page, so the viewer shows its no-photo state.
const NO_PAGES: Page[] = [{ id: 'p1', index: 0, status: 'done', error: null, lines: [], model: null, readMs: null, groupSuggestion: null }]

/** Wireframes pass fixtures; the live library passes `runSearch`, `suggestions` and `onGroup`. */
export default function LibraryScreen({ docs, account, initialSearch = 'idle', suggestFor, runSearch, suggestions, onGroup, status, onRetry, onAddFiles, walkthrough = false, onWalkthroughDone, uid, onDelete, loadPages, loadPhoto }: {
  docs: Doc[]
  account?: Account
  initialSearch?: SearchPhase
  suggestFor?: string
  runSearch?: (q: string) => Promise<{ hits: Hit[]; source: Where }>
  suggestions?: Record<string, Suggestion>
  onGroup?: (docId: string, accept: boolean) => Promise<void> | void
  status?: ModelStatus | null
  onRetry?: () => void
  onAddFiles?: (files: File[]) => void
  walkthrough?: boolean
  onWalkthroughDone?: () => void
  uid?: string
  onDelete?: (doc: Doc) => Promise<void>
  loadPages?: (doc: Doc) => Promise<Page[]>
  loadPhoto?: (doc: Doc, pageId: string) => Promise<string | null>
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
  // The sample note lives on this device only; any close of the tour (finish, Skip, Escape) forms it.
  const scope = uid ?? 'local'
  const [formed, setFormed] = useState(() => readSample(scope))
  const { step, typed, start, cont, close, setTyped } = useWalkthrough(LIBRARY_STEPS.length, () => {
    setFormed(formSample(scope))
    done.current?.()
  })
  const walking = step !== null
  useEffect(() => { if (walkthrough) start() }, [walkthrough]) // eslint-disable-line react-hooks/exhaustive-deps
  const was = useRef(false)
  useEffect(() => {
    if (!walking && was.current) root.current?.querySelector<HTMLElement>('[aria-label="Find a document"]')?.focus()
    was.current = walking
  }, [walking])
  const target = step === null ? undefined : LIBRARY_STEPS[step].target
  // The sample note: drops into +, arrives with skeleton lines, then reads once its caption has typed.
  const sample: SamplePhase | undefined = step === 0 ? 'drop' : step === 1 ? (typed ? 'read' : 'arrive') : step === 2 ? 'filed' : step === 3 ? 'open' : undefined
  const stage = sample !== undefined && sample !== 'drop'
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
  const actions = onDelete && ((doc: Doc) => <DeleteDocumentAction title={doc.title} onDelete={() => onDelete(doc)} menu items={calendarLink(doc) ? <CalendarMenuItems doc={doc} /> : undefined} />)

  const [scanDoc, setScanDoc] = useState<Doc>()
  const [scanPages, setScanPages] = useState<Page[]>()
  const scanRun = useRef(0)
  function showScan(doc: Doc) {
    const id = ++scanRun.current
    setScanDoc(doc)
    setScanPages(undefined)
    ;(loadPages ? loadPages(doc) : Promise.resolve(NO_PAGES)).then(
      (p) => { if (id === scanRun.current) setScanPages(p) },
      () => { if (id === scanRun.current) { setScanDoc(undefined); toast.error('The scan could not be opened. Try again.') } },
    )
  }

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
  const { view: saved, setView } = useLibraryView()
  const view: LibraryView = walking ? 'cards' : saved // the tour shows Cards without changing the saved choice
  const empty = docs.length === 0
  return (
    <MotionConfig reducedMotion="user">
    <LayoutGroup>
    <div ref={root} className="min-h-screen" {...(walking && { role: 'dialog', 'aria-modal': true, 'aria-label': 'How the library works', onClick: cont })}>
      <LibraryBackground />
      <div inert={walking}>
      <AppHeader account={account}>
        <Link to="/docs?tour=1" className="rounded-sm text-[0.8125rem] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center">
          <span className="md:hidden">Tutorial</span>
          <span className="max-md:hidden">Replay tutorial</span>
        </Link>
      </AppHeader>
      <DebugStrip />
      <main className={cn('mx-auto max-w-6xl px-4 pb-56 md:px-6 md:pb-10', walking && 'max-md:pb-72')}>
        <div className="relative mx-auto w-full max-w-[640px] pt-[8vh] md:pt-[16vh]">
          <h1 className="pb-6 text-center font-page text-[1.375rem] font-semibold md:text-[1.75rem]">What are you looking for?</h1>
          <div className={cn('fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] md:static md:z-auto md:border-0 md:bg-transparent md:p-0', walking && 'z-50 max-md:pb-[4.5rem] border-transparent bg-background/60 backdrop-blur-xl md:z-auto md:bg-transparent md:backdrop-blur-none')}>
            <PromptBar key={phase === 'idle' ? 'idle' : query} value={phase === 'idle' ? '' : query} busy={phase === 'searching'} status={status} onRetry={onRetry} onAddFiles={onAddFiles} onSearch={search} onClear={clear} walkTarget={target} />
          </div>
        </div>
            {phase === 'idle' ? (empty ? (
              <section className="pt-10 md:pt-20"><DocGrid docs={[]} sample={formed ? sampleDoc(formed) : undefined} /><p className="mt-6 text-center text-[0.9375rem] text-muted-foreground">Add a page with the + button.</p></section>
            ) : (
              <section className="pt-10 md:pt-20">
                <div className="flex items-center justify-between pb-3">
                  <h2 className="text-[0.9375rem] font-semibold">Your documents</h2>
                  <div className="flex gap-1.5">
                    {onAddFiles && (
                      // Opens the prompt bar's own picker, so both buttons share one add path.
                      <Button disabled={walking} onClick={() => root.current?.querySelector<HTMLInputElement>('[role=search] input[type=file]')?.click()} className="hidden rounded-[6px] md:inline-flex pointer-coarse:min-h-11">
                        <PlusIcon weight="bold" data-icon="inline-start" />
                        Add a document
                      </Button>
                    )}
                    {(['cards', 'list'] as LibraryView[]).map((v) => (
                      <Button key={v} variant="outline" aria-pressed={view === v} onClick={() => setView(v)} className="rounded-[6px] capitalize pointer-coarse:min-h-11 aria-pressed:bg-accent">{v === 'cards' ? 'Cards' : 'List'}</Button>
                    ))}
                  </div>
                </div>
                {view === 'cards' ? <DocGrid docs={docs} below={below} loadThumb={uid ? (d) => backfillThumb(uid, d) : undefined} scope={uid} actions={actions} onShowScan={showScan} /> : <DocList rows={rows} below={below} uid={uid} actions={actions} />}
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
                            <WhereLabel where={source === 'device' ? 'device' : 'cloud'}>{source === 'device' ? 'Searched on device' : source === 'cloud' ? 'Searched in the cloud' : 'Matched by keywords'}</WhereLabel>
                            <span><span className="font-mono">{rows.length}</span> {rows.length === 1 ? 'match' : 'matches'}</span>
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
                      {phase === 'results' && <DocList rows={rows} below={below} uid={uid} actions={actions} />}
                    </div>
                  </div>
                </div>
              </section>
            )}
      </main>
      </div>
      <ScanViewer
        open={!!scanDoc} onOpenChange={(o) => { if (!o) { scanRun.current++; setScanDoc(undefined) } }}
        title={scanDoc?.title ?? ''} pages={scanPages} startId={scanPages?.[0]?.id} masked={false}
        photo={(pageId) => (scanDoc && loadPhoto ? loadPhoto(scanDoc, pageId) : Promise.resolve(null))}
      />
      {walking && (
        <>
          <WalkthroughOverlay />
          {sample === 'drop' && <SampleNote phase="drop" />}
          {/* Caption and sample read as one group, a little above centre; other steps keep the caption clear of the lifted bar. */}
          <div className={cn('fixed inset-0 z-50 flex flex-col items-center px-4', stage ? 'justify-center-safe gap-6 overflow-y-auto pt-14 pb-[13rem] md:gap-8 md:pb-[14vh]' : 'pt-[8vh] md:pt-[9vh]')}>
            <WalkthroughChrome step={step} count={LIBRARY_STEPS.length} captions={CAPTIONS} typed={typed} onTyped={() => setTyped(true)} onContinue={cont} onClose={close} captionClassName="md:max-w-4xl" />
            {/* Reserves the measured step-3 stage height so the caption holds still while the sample grows. */}
            <div className={cn('flex w-full flex-col items-center', stage && 'min-h-[379px] sm:min-h-[383px]')}>
              <AnimatePresence mode="popLayout">
                {stage && (
                  <motion.div key="stage" exit={{ opacity: 0 }} transition={{ duration: 0.2 }} data-walk="sample" data-active="true" className={cn(LIFTED, 'w-fit max-w-full rounded-[6px] p-4')}>
                    <SampleNote phase={sample} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </>
      )}
    </div>
    </LayoutGroup>
    </MotionConfig>
  )
}
