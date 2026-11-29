import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Link } from 'react-router'
import { PlusIcon } from '@phosphor-icons/react'
import AppHeader from '@/components/AppHeader'
import type { Account } from '@/components/AccountMenu'
import DebugStrip from '@/components/DebugStrip'
import DocRow from '@/components/DocRow'
import GroupSuggestion from '@/components/GroupSuggestion'
import mark from '@/assets/brand/ksnap-mark.svg'
import PromptBar from '@/components/PromptBar'
import WhereLabel from '@/components/WhereLabel'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { exampleQuery, noMatchQuery, searchFixture, suggestion } from '@/fixtures'
import type { ModelStatus } from '@/ai/status'
import type { Doc } from '@/lib/types'

const EXAMPLES = ['receipts from last week over $30', 'my chemistry notes', 'anything about derivatives']

export type SearchPhase = 'idle' | 'searching' | 'results' | 'none'

const startQuery: Record<SearchPhase, string> = { idle: '', searching: exampleQuery, results: exampleQuery, none: noMatchQuery }

export type Hit = { id: string; why?: string }
type Where = 'device' | 'cloud'
type Suggestion = { into: string; pageNumber: number; source?: 'device' | 'cloud' }

/** Wireframes pass fixtures; the live library passes `runSearch`, `suggestions` and `onGroup`. */
export default function LibraryScreen({ docs, account, initialSearch = 'idle', suggestFor, runSearch, suggestions, onGroup, status, onAddFiles }: {
  docs: Doc[]
  account?: Account
  initialSearch?: SearchPhase
  suggestFor?: string
  runSearch?: (q: string) => Promise<{ hits: Hit[]; source: Where }>
  suggestions?: Record<string, Suggestion>
  onGroup?: (docId: string, accept: boolean) => Promise<void> | void
  status?: ModelStatus | null
  onAddFiles?: (files: File[]) => void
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
  const picker = useRef<HTMLInputElement>(null)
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
  return (
    <div className="min-h-screen">
      <AppHeader account={account} />
      <DebugStrip />
      <main className="mx-auto max-w-6xl px-4 pb-56 md:px-6 md:pb-10">
        {docs.length > 0 ? (
          <>
            <div className="mx-auto w-full max-w-[640px] pt-12 md:pt-20">
              <h1 className="pb-5 text-center font-page text-[1.375rem] font-semibold">What are you looking for?</h1>
              <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] md:static md:z-auto md:border-0 md:bg-transparent md:p-0">
                <PromptBar key={phase === 'idle' ? 'idle' : query} value={phase === 'idle' ? '' : query} busy={phase === 'searching'} status={status} onAddFiles={onAddFiles} onSearch={search} onClear={clear} />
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
            </div>
            {phase === 'idle' ? (
              <section className="pt-10 md:pt-14">
                <h2 className="pb-3 text-[0.9375rem] font-semibold">Your documents</h2>
                <div className="border-t border-border">
                  {rows.map(({ d, why }) => <DocRow key={d.id} doc={d} why={why} below={below(d.id)} />)}
                </div>
              </section>
            ) : (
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
                    <div className={phase === 'none' ? '' : 'border-t border-border'} aria-busy={phase === 'searching'}>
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
                      {phase === 'results' && rows.map(({ d, why }) => <DocRow key={d.id} doc={d} why={why} below={below(d.id)} />)}
                    </div>
                  </div>
                </div>
              </section>
            )}
          </>
        ) : (
          <>
            <h1 className="pt-10 pb-4 text-[1.5rem] font-bold tracking-tight">Documents</h1>
            <div className="max-w-md border-t border-border pt-8">
              <p className="text-[1.125rem] font-medium">No documents yet</p>
              <p className="mt-2 mb-6 leading-relaxed text-muted-foreground">
                Add a photo of a page. The text shows up here as you go.
              </p>
              <input
                ref={picker}
                type="file"
                multiple
                accept="image/jpeg,image/png"
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) onAddFiles?.(f) }}
              />
              <Button onClick={() => picker.current?.click()}>
                <PlusIcon data-icon="inline-start" />
                Add your first document
              </Button>
              <Link to="/tutorial" className="mt-4 block text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">Take the tour</Link>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
