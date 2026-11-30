import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import AppHeader from '@/components/AppHeader'
import type { DeviceState } from '@/components/DeviceControl'
import { Button } from '@/components/ui/button'
import DocumentScreen from '@/screens/DocumentScreen'
import { acceptGroup, addPage, applyFix, backfillMeta, deleteDocument, dismissGroup, fillTypedFields, getImage, listenDoc, listenPages, retryPage, runPending, setDocType, setFields, setTitle, updateLine } from '@/data/docs'
import { signOut, useUser } from '@/auth'
import { repairLatex } from '@/ai/repair'
import { deviceStatus, prepareDevice } from '@/ai/device'
import { renderCheck } from '@/lib/latex'
import { appCheckMessage } from '@/lib/appCheck'
import { needsMeta, typedFieldsWanted, pendingDelayMs, pendingWork } from '@/data/process'
import type { Doc, Page } from '@/lib/types'
import { cardShape, effectiveType, sameKind } from '@/lib/doctype'

const message = appCheckMessage
const fail = (fallback: string) => (e: unknown) => void toast.error(message(e, fallback))
const deviceStates = { unavailable: 'unavailable', downloadable: 'ready', downloading: 'downloading', available: 'on' } as const
const noPages: Page[] = []

const backfilled = new Set<string>()
const typedTried = new Set<string>()
/** Tests only. */
export const resetBackfilled = () => { backfilled.clear(); typedTried.clear() }

export default function Document({ uid, docId }: { uid: string; docId: string }) {
  const navigate = useNavigate()
  const { hash } = useLocation()
  const user = useUser()
  const account = user ? { name: user.displayName, email: user.email, photoURL: user.photoURL, onSignOut: () => void signOut() } : undefined
  const [doc, setDoc] = useState<Doc | null | undefined>()
  const [pageSnapshot, setPages] = useState<Page[]>()
  const pages = pageSnapshot ?? noPages
  const [photos, setPhotos] = useState<Record<string, string>>({})
  const [arriveId, setArriveId] = useState<string>()
  const [device, setDevice] = useState<DeviceState>('unavailable')
  const [resolved, setResolved] = useState(false)
  const [progress, setProgress] = useState(0)
  const [pending, setPending] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const seen = useRef<Record<string, Page['status']>>({})
  const asked = useRef(new Set<string>())
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  const deleting = useRef(false)
  useEffect(() => listenDoc(uid, docId, (next) => {
    if (next !== null || !deleting.current) setDoc(next)
  }), [uid, docId])
  const [target, setTarget] = useState<Doc | null>(null)
  const targetId = pageSnapshot?.find((p) => p.groupSuggestion)?.groupSuggestion?.docId
  useEffect(() => (targetId ? listenDoc(uid, targetId, setTarget) : setTarget(null)), [uid, targetId])

  async function remove() {
    deleting.current = true
    try {
      await deleteDocument(uid, docId)
      if (alive.current) navigate('/docs', { replace: true })
    } finally {
      deleting.current = false
    }
  }
  useEffect(() => {
    seen.current = {}
    asked.current = new Set()
    return listenPages(uid, docId, (next) => {
      // A page that was reading and is now done arrives with animation; pages present at first load do not.
      const first = Object.keys(seen.current).length === 0
      for (const p of next) {
        if (!first && seen.current[p.id] === 'reading' && p.status === 'done') setArriveId(p.id)
        seen.current[p.id] = p.status
      }
      setPages(next)
    })
  }, [uid, docId])
  useEffect(() => {
    if (!arriveId) return
    const t = setTimeout(() => setArriveId(undefined), 2500)
    return () => clearTimeout(t)
  }, [arriveId])

  // Photos load once per page, as the page appears; error pages with no stored photo stay as a placeholder.
  useEffect(() => {
    for (const p of pages) {
      if (asked.current.has(p.id)) continue
      asked.current.add(p.id)
      getImage(uid, docId, p.id).then(
        (jpeg) => { if (jpeg && alive.current) setPhotos((s) => ({ ...s, [p.id]: `data:image/jpeg;base64,${jpeg}` })) },
        () => asked.current.delete(p.id),
      )
    }
  }, [pages, uid, docId])

  // Filing and grouping run here, on the device that views the document, so phone snaps get filed by the laptop's Nano.
  const delay = pendingDelayMs(device, resolved)
  const work = doc ? pendingWork(doc, pages) : null
  const hasWork = !!(work && (work.file || work.group))
  const latest = useRef({ doc, pages })
  latest.current = { doc, pages }
  useEffect(() => {
    if (delay === 0 && hasWork) void runPending(uid, docId)
  }, [doc, pages, delay, hasWork, uid, docId])
  // Without on-device AI, wait so a laptop with Nano can file first; then re-check against the latest data.
  useEffect(() => {
    if (!delay || !hasWork) return
    const t = setTimeout(() => {
      const { doc: d, pages: p } = latest.current
      const w = d && pendingWork(d, p)
      if (w && (w.file || w.group)) void runPending(uid, docId)
    }, delay)
    return () => clearTimeout(t)
  }, [delay, hasWork, uid, docId])

  // Documents read before labels existed get them once per document per session; a failure retries next session.
  const stale = needsMeta(pages)
  useEffect(() => {
    if (!stale || backfilled.has(docId)) return
    backfilled.add(docId)
    backfillMeta(uid, docId).catch((e) => console.error('Backfilling labels failed', e))
  }, [stale, uid, docId])

  // Empty fields of the chosen Show as type are read once; a failure retries next session.
  const wanted = doc ? typedFieldsWanted(doc, pages) : null
  useEffect(() => {
    if (!wanted || typedTried.has(`${docId}|${wanted}`)) return
    typedTried.add(`${docId}|${wanted}`)
    fillTypedFields(uid, docId, wanted).catch((e) => console.error('Reading fields failed', e))
  }, [wanted, uid, docId])

  useEffect(() => {
    deviceStatus().then((s) => setDevice(deviceStates[s]), () => {}).finally(() => setResolved(true)) // a failed check counts as unavailable
  }, [])

  const turnOn = useCallback(() => {
    setProgress(0)
    setDevice('downloading')
    prepareDevice((p) => setProgress(Math.round(p <= 1 ? p * 100 : p))).then(
      () => setDevice('on'),
      (e) => { setDevice('ready'); toast.error(message(e, 'On-device AI did not download. Try again.')) },
    )
  }, [])

  async function fix(pageId: string, i: number) {
    const text = pages.find((p) => p.id === pageId)?.lines[i]?.text
    if (text === undefined) return
    try {
      const check = renderCheck(text)
      const r = await repairLatex(text, check.ok ? '' : check.error)
      if (!r) return void toast.error('Could not fix this line. Edit it by hand.')
      if (!(await applyFix(uid, docId, pageId, i, r.text, r.source, text))) toast.error('This line changed while it was being fixed. Nothing was replaced.')
    } catch (e) {
      toast.error(message(e, 'Could not fix this line. Edit it by hand.'))
    }
  }

  async function group(accept: boolean, target: string) {
    setPending(true)
    setLeaving(accept)
    try {
      if (accept) {
        await acceptGroup(uid, docId)
        navigate(`/docs/${target}`)
      } else await dismissGroup(uid, docId)
    } catch (e) {
      setLeaving(false)
      toast.error(message(e, 'That did not save. Try again.'))
    } finally {
      if (alive.current) setPending(false)
    }
  }

  if (doc === undefined) return null
  if (doc === null && leaving) return null // the source document empties when its page moves; the target opens next
  if (doc === null)
    return (
      <div className="min-h-screen">
        <AppHeader account={account} />
        <main className="mx-auto max-w-6xl px-4 py-16 md:px-6">
          <h1 className="text-[1.5rem] font-semibold tracking-tight">This document is not here</h1>
          <p className="mt-2 text-muted-foreground">It may have moved to another document, or the link is wrong.</p>
          <Button nativeButton={false} render={<Link to="/docs" />} className="mt-6">Back to your library</Button>
        </main>
      </div>
    )

  const stored = pages.find((p) => p.groupSuggestion)?.groupSuggestion
  const g = stored && (!target || sameKind(effectiveType(doc, pages), cardShape(target))) ? stored : undefined // never across obviously different types
  return (
    <DocumentScreen
      doc={doc}
      onDelete={remove}
      account={account}
      pages={pages}
      pagesReady={pageSnapshot !== undefined}
      pageTarget={hash.slice(1)}
      photos={photos}
      loadPhoto={(id) => getImage(uid, docId, id).then((j) => j ? `data:image/jpeg;base64,${j}` : null)}
      device={device}
      deviceProgress={progress}
      arriveId={arriveId}
      suggestion={g ? { into: g.title, pageNumber: g.pageNumber, source: g.source, pending, onAccept: () => void group(true, g.docId), onKeep: () => void group(false, g.docId) } : undefined}
      onTurnOn={turnOn}
      onTitle={(title, subject) => setTitle(uid, docId, title, subject, 'user').catch(fail('The title did not save. Try again.'))}
      onShowAs={(t) => setDocType(uid, docId, t).catch(fail('The view did not change. Try again.'))}
      onFields={(f, keys) => setFields(uid, docId, keys, f).catch(fail('The fields did not save. Try again.'))}
      onAddFile={(f, onAdded) => addPage(uid, docId, f, (id) => { if (alive.current) onAdded(id) }).catch(fail('That page could not be added. Try again.'))}
      onReject={(reason) => toast.error('File not added', { description: reason })}
      onRetry={(id) => retryPage(uid, docId, id).catch(fail('That page could not be read again. Try again.'))}
      onEditLine={(id, i, t) => updateLine(uid, docId, id, i, t).catch(fail('That edit did not save. Try again.'))}
      onFixLine={(id, i) => void fix(id, i)}
    />
  )
}
