import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { PlusIcon } from '@phosphor-icons/react'
import AppHeader from '@/components/AppHeader'
import DebugStrip from '@/components/DebugStrip'
import DocRow from '@/components/DocRow'
import GroupSuggestion from '@/components/GroupSuggestion'
import PromptBar from '@/components/PromptBar'
import WhereLabel from '@/components/WhereLabel'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { exampleQuery, noMatchQuery, searchFixture, suggestion } from '@/fixtures'
import type { ModelStatus } from '@/ai/status'
import type { Doc } from '@/lib/types'

export type SearchPhase = 'idle' | 'searching' | 'results' | 'none'

const startQuery: Record<SearchPhase, string> = { idle: '', searching: exampleQuery, results: exampleQuery, none: noMatchQuery }

export type Hit = { id: string; why?: string }
type Where = 'device' | 'cloud'
type Suggestion = { into: string; pageNumber: number; source?: 'device' | 'cloud' }

/** Wireframes pass fixtures; the live library passes `runSearch`, `suggestions` and `onGroup`. */
export default function LibraryScreen({ docs, onNew, onSignOut, initialSearch = 'idle', suggestFor, runSearch, suggestions, onGroup, status, onAddFiles }: {
  docs: Doc[]
  onNew?: () => void
  onSignOut?: () => void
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
  const newButton = (className?: string) => (
    <Button onClick={onNew} className={className}>
      <PlusIcon data-icon="inline-start" />
      New document
    </Button>
  )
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
      <AppHeader>
        {docs.length > 0 && newButton('hidden md:inline-flex')}
        {onSignOut && <Button variant="ghost" onClick={onSignOut}>Sign out</Button>}
      </AppHeader>
      <DebugStrip />
      <main className="mx-auto max-w-6xl px-4 pb-28 md:px-6 md:pb-0">
        {docs.length > 0 && (
          <div className="mx-auto w-full max-w-[640px] pt-16 pb-10 md:pt-24 md:pb-14">
            <PromptBar key={phase === 'idle' ? 'idle' : query} value={phase === 'idle' ? '' : query} busy={phase === 'searching'} status={status} onAddFiles={onAddFiles} onSearch={search} onClear={clear} />
          </div>
        )}
        <h1 className={docs.length > 0 ? 'pb-3 text-[0.9375rem] font-semibold' : 'pt-10 pb-4 text-[1.5rem] font-bold tracking-tight'}>Documents</h1>
        {docs.length === 0 ? (
          <div className="max-w-md border-t border-border pt-8">
            <p className="text-[1.125rem] font-medium">No documents yet</p>
            <p className="mt-2 mb-6 leading-relaxed text-muted-foreground">
              Start a document, then photograph a page on your phone. The text shows up here as you go.
            </p>
            {newButton()}
          </div>
        ) : (
          <>
            {phase === 'results' && (
              <p className="mb-2 flex items-center gap-2 text-[0.8125rem] text-muted-foreground">
                <WhereLabel where={source}>{source === 'device' ? 'Searched on device' : 'Searched in the cloud'}</WhereLabel>
                <span><span className="font-mono">{hits.length}</span> {hits.length === 1 ? 'match' : 'matches'}</span>
              </p>
            )}
            <div className="border-t border-border" aria-busy={phase === 'searching'}>
              {phase === 'searching' && [0, 1].map((i) => (
                <div key={i} className="border-b border-border px-2 py-3.5" aria-label="Searching">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="mt-2 h-3.5 w-1/3" />
                  <Skeleton className="mt-2 h-3.5 w-2/5" />
                </div>
              ))}
              {phase === 'none' && (
                <div className="border-b border-border px-2 py-6">
                  <p className="text-[0.9375rem]">Nothing matches that. Try different words, or clear the search.</p>
                  <Button variant="outline" className="mt-3" onClick={clear}>Clear search</Button>
                </div>
              )}
              {(phase === 'idle' || phase === 'results') && rows.map(({ d, why }) => (
                <DocRow key={d.id} doc={d} why={why} below={below(d.id)} />
              ))}
            </div>
          </>
        )}
      </main>
      {docs.length > 0 && (
        <div data-print="hide" className="fixed inset-x-0 bottom-0 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden print:hidden">
          {newButton('h-12 w-full')}
        </div>
      )}
    </div>
  )
}
