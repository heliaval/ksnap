import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import LibraryScreen from '@/screens/LibraryScreen'
import { acceptGroup, createDoc, dismissGroup, listenDocs, listenPages } from '@/data/docs'
import { keywordCandidates, searchDocs } from '@/ai/library'
import { deviceStatus, warmUp } from '@/ai/device'
import { signOut } from '@/auth'
import type { Doc } from '@/lib/types'

const isoDay = (d: Date) => d.toLocaleDateString('en-CA')

/** What the model sees per document. Page text loads per page, so summaries use title, type, tags and date only. */
export function docSummary(d: Doc): string {
  return `${d.title || 'Untitled'}. Type: ${d.subject || 'unknown'}. Tags: ${d.tags.join(', ') || 'none'}. Date: ${isoDay(d.updatedAt)}.`
}

export default function Library({ uid }: { uid: string }) {
  const navigate = useNavigate()
  const [docs, setDocs] = useState<Doc[]>([])
  const [suggestions, setSuggestions] = useState<Record<string, { into: string; pageNumber: number }>>({})

  useEffect(() => listenDocs(uid, setDocs), [uid])
  useEffect(() => { deviceStatus().then((s) => { if (s === 'available') void warmUp() }).catch(() => {}) }, [uid])

  // A grouping suggestion lives on a document's only page, so single-page rows watch their page.
  const single = docs.filter((d) => d.pageCount === 1).map((d) => d.id).join(',')
  useEffect(() => {
    const stops = single.split(',').filter(Boolean).map((id) =>
      listenPages(uid, id, (pages) => {
        const g = pages[0]?.groupSuggestion
        setSuggestions((s) => {
          if (!g && !s[id]) return s
          const { [id]: _, ...rest } = s
          return g ? { ...rest, [id]: { into: g.title, pageNumber: g.pageNumber } } : rest
        })
      }),
    )
    return () => stops.forEach((stop) => stop())
  }, [uid, single])

  const byId = useMemo(() => new Map(docs.map((d) => [d.id, d])), [docs])
  const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : 'Something went wrong. Try again.')

  return (
    <LibraryScreen
      docs={docs}
      suggestions={suggestions}
      onSignOut={() => void signOut()}
      onNew={() => createDoc(uid).then((id) => navigate(`/docs/${id}`), fail)}
      onGroup={(id, accept) => (accept ? acceptGroup : dismissGroup)(uid, id).catch(fail)}
      runSearch={async (q) => {
        const found = keywordCandidates(docs, {}, q) // ponytail: page text is not loaded, so keywords match title, type and tags only
        const r = await searchDocs(q, isoDay(new Date()), found.map((d) => ({ id: d.id, summary: docSummary(d) })))
        return { hits: r.ids.flatMap((id) => (byId.has(id) ? [{ id }] : [])), source: r.source }
      }}
    />
  )
}
