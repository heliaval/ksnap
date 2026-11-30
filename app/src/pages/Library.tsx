import { useEffect, useMemo, useRef, useState } from 'react'
import { acceptsFile } from '@/lib/image'
import { appCheckMessage } from '@/lib/appCheck'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import LibraryScreen from '@/screens/LibraryScreen'
import { acceptGroup, addPage, createDoc, deleteDocument, dismissGroup, listenDocs, getImage, getPages, listenPages, runPending } from '@/data/docs'
import { keywordCandidates, searchDocs } from '@/ai/library'
import { warmUp } from '@/ai/device'
import { useModelStatus } from '@/ai/status'
import { signOut, useUser } from '@/auth'
import { maskDigits } from '@/lib/doctype'
import type { Doc } from '@/lib/types'

const isoDay = (d: Date) => d.toLocaleDateString('en-CA')

/** What the model sees per document: title, type, tags, date and the start of the saved page text (totals included). */
export function docSummary(d: Doc): string {
  return [d.title || 'Untitled', d.subject || 'unknown', [...new Set([...d.tags, ...(d.labels ?? []).slice(0, 20)])].join(', ') || 'none', isoDay(d.updatedAt), maskDigits(d.searchText ?? '').slice(0, 200)].join(' | ')
}

export default function Library({ uid, walkthrough, onWalkthroughDone }: { uid: string; walkthrough?: boolean; onWalkthroughDone?: () => void }) {
  const navigate = useNavigate()
  const user = useUser()
  const [docs, setDocs] = useState<Doc[]>([])
  const [suggestions, setSuggestions] = useState<Record<string, { into: string; pageNumber: number; source: 'device' | 'cloud' }>>({})

  const deleting = useRef<Doc | null>(null)
  useEffect(() => listenDocs(uid, (next) => {
    // Firestore may publish a local removal before the delete is acknowledged.
    const inFlight = deleting.current
    setDocs((current) => {
      if (!inFlight || next.some((d) => d.id === inFlight.id)) return next
      const index = Math.max(0, current.findIndex((d) => d.id === inFlight.id))
      return [...next.slice(0, index), inFlight, ...next.slice(index)]
    })
  }), [uid])

  async function remove(doc: Doc) {
    deleting.current = doc
    try {
      await deleteDocument(uid, doc.id)
      setDocs((current) => current.filter((d) => d.id !== doc.id))
    } finally {
      deleting.current = null
    }
  }
  const { device, status, retry } = useModelStatus()
  const nanoOn = device === 'available'
  useEffect(() => { if (nanoOn) void warmUp() }, [nanoOn])

  // Nano runs one prompt at a time: file unfiled documents here, at most 2 at once, each doc once at a time.
  const inflight = useRef(new Set<string>())
  const waiting = useRef<string[]>([])
  useEffect(() => {
    if (!nanoOn) return
    const pump = () => {
      while (inflight.current.size < 2 && waiting.current.length) {
        const id = waiting.current.shift()!
        inflight.current.add(id)
        runPending(uid, id).catch((e) => console.error('Filing failed', e)).finally(() => { inflight.current.delete(id); pump() })
      }
    }
    for (const d of docs) {
      if (d.titleSource === null && !d.titleUserSet && d.pageCount > 0 && !inflight.current.has(d.id) && !waiting.current.includes(d.id)) waiting.current.push(d.id)
    }
    pump()
  }, [uid, nanoOn, docs])

  // A grouping suggestion lives on a document's only page, so single-page rows watch their page.
  const single = docs.filter((d) => d.pageCount === 1).map((d) => d.id).join(',')
  useEffect(() => {
    const stops = single.split(',').filter(Boolean).map((id) =>
      listenPages(uid, id, (pages) => {
        const g = pages[0]?.groupSuggestion
        setSuggestions((s) => {
          if (!g && !s[id]) return s
          const { [id]: _, ...rest } = s
          return g ? { ...rest, [id]: { into: g.title, pageNumber: g.pageNumber, source: g.source } } : rest
        })
      }),
    )
    return () => stops.forEach((stop) => stop())
  }, [uid, single])

  const byId = useMemo(() => new Map(docs.map((d) => [d.id, d])), [docs])
  const fail = (e: unknown) => toast.error(appCheckMessage(e, 'Something went wrong. Try again.'))

  const adding = useRef(false)
  async function addFiles(files: File[]) {
    if (adding.current || !files.length) return
    const ok = files.filter((f) => {
      const r = acceptsFile(f)
      if (!r.ok) toast.error('File not added', { description: r.reason })
      return r.ok
    })
    if (!ok.length) return
    adding.current = true
    try {
      const id = await createDoc(uid)
      let added = 0
      let last: unknown
      for (const f of ok) {
        try { await addPage(uid, id, f); added++ } catch (e) { last = e }
      }
      if (added) navigate(`/docs/${id}`)
      else toast.error('File not added', { description: appCheckMessage(last, 'Something went wrong. Try again.') })
    } catch (e) {
      fail(e)
    } finally {
      adding.current = false
    }
  }

  return (
    <LibraryScreen
      docs={docs}
      onDelete={remove}
      uid={uid}
      loadPages={(d) => getPages(uid, d.id)}
      loadPhoto={(d, id) => getImage(uid, d.id, id).then((j) => (j ? `data:image/jpeg;base64,${j}` : null))}
      suggestions={suggestions}
      status={status}
      onRetry={retry}
      walkthrough={walkthrough}
      onWalkthroughDone={onWalkthroughDone}
      onAddFiles={(f) => void addFiles(f)}
      account={user ? { name: user.displayName, email: user.email, photoURL: user.photoURL, onSignOut: () => void signOut() } : undefined}
      onGroup={(id, accept) => (accept ? acceptGroup : dismissGroup)(uid, id)}
      runSearch={async (q) => {
        const found = keywordCandidates(docs, Object.fromEntries(docs.map((d) => [d.id, d.searchText ?? ''])), q)
        const r = await searchDocs(q, isoDay(new Date()), found.map((d) => ({ id: d.id, summary: docSummary(d) })))
        return { hits: r.ids.flatMap((id) => (byId.has(id) ? [{ id }] : [])), source: r.source }
      }}
    />
  )
}
