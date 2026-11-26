import { useState } from 'react'
import { PlusIcon } from '@phosphor-icons/react'
import AppHeader from '@/components/AppHeader'
import DocRow from '@/components/DocRow'
import GroupSuggestion from '@/components/GroupSuggestion'
import SearchBar from '@/components/SearchBar'
import WhereLabel from '@/components/WhereLabel'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { exampleQuery, noMatchQuery, searchFixture, suggestion } from '@/fixtures'
import type { Doc } from '@/lib/types'

export type SearchPhase = 'idle' | 'searching' | 'results' | 'none'

const startQuery: Record<SearchPhase, string> = { idle: '', searching: exampleQuery, results: exampleQuery, none: noMatchQuery }

export default function LibraryScreen({ docs, onNew, initialSearch = 'idle', suggestFor }: { docs: Doc[]; onNew?: () => void; initialSearch?: SearchPhase; suggestFor?: string }) {
  const [phase, setPhase] = useState<SearchPhase>(initialSearch)
  const [query, setQuery] = useState(startQuery[initialSearch])
  const [grouped, setGrouped] = useState(false)
  const hits = searchFixture(query)
  const newButton = (
    <Button onClick={onNew}>
      <PlusIcon data-icon="inline-start" />
      New document
    </Button>
  )
  function search(q: string) {
    setQuery(q)
    setPhase('searching')
    setTimeout(() => setPhase(searchFixture(q).length ? 'results' : 'none'), 900)
  }
  const clear = () => { setQuery(''); setPhase('idle') }
  const rows = phase === 'results'
    ? hits.flatMap((h) => { const d = docs.find((x) => x.id === h.id); return d ? [{ d, why: h.why }] : [] })
    : docs.map((d) => ({ d, why: undefined }))
  return (
    <div className="min-h-screen">
      <AppHeader>{docs.length > 0 && newButton}</AppHeader>
      <main className="mx-auto max-w-6xl px-4 md:px-6">
        <h1 className="pt-10 pb-4 text-[1.5rem] font-semibold tracking-tight">Documents</h1>
        {docs.length === 0 ? (
          <div className="max-w-md border-t border-border pt-8">
            <p className="text-[1.125rem] font-medium">No documents yet</p>
            <p className="mt-2 mb-6 leading-relaxed text-muted-foreground">
              Start a document, then photograph a page on your phone. The text shows up here as you go.
            </p>
            {newButton}
          </div>
        ) : (
          <>
            <div className="mb-5 max-w-2xl">
              <SearchBar key={phase === 'idle' ? 'idle' : query} value={phase === 'idle' ? '' : query} onSearch={search} onClear={clear} />
            </div>
            {phase === 'results' && (
              <p className="mb-2 flex items-center gap-2 text-[0.8125rem] text-muted-foreground">
                <WhereLabel where="device">Searched on device</WhereLabel>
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
                <DocRow
                  key={d.id}
                  doc={d}
                  why={why}
                  below={d.id === suggestFor && !grouped ? <GroupSuggestion {...suggestion} onAccept={() => setGrouped(true)} onKeep={() => setGrouped(true)} /> : undefined}
                />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
