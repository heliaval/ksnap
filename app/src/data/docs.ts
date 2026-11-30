import {
  addDoc, collection, deleteDoc, doc as fdoc, getDoc, getDocs, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, updateDoc, writeBatch,
  type DocumentData, type Unsubscribe,
} from 'firebase/firestore'
import { db } from '@/firebase'
import { fileDoc } from '@/ai/library'
import { readFields, readPage } from '@/ai/read'
import { repairLatex } from '@/ai/repair'
import { deviceStatus } from '@/ai/device'
import { cardShape, cleanFields, userFieldKeys } from '@/lib/doctype'
import { downscaleToJpeg } from '@/lib/image'
import { makeThumb, THUMB_V } from '@/lib/thumb'
import { forgetThumb } from '@/lib/useThumb'
import { renderCheck } from '@/lib/latex'
import type { Doc, DocType, Line, Page } from '@/lib/types'
import { acceptGroup as moveGroupPage, derivedMeta, fieldsReadFor, fileIfReady, needsMeta, nextIndex, pendingWork, processPage, seenPages, suggestGroup, titlePatch } from './process'

export { dismissGroup, titlePatch } from './process'

const MAX_JPEG = 900000 // firestore.rules: images.jpeg must be shorter
const TOO_BIG = 'The photo is too large to store. Try a smaller photo.'
type Fixer = 'device' | 'cloud'

/** Only index i changes. A fix records its source; a plain edit marks the line edited. */
export function lineEditPatch(lines: Line[], i: number, text: string, fix: Fixer | null = null): Line[] {
  return lines.map((l, k) =>
    k !== i ? l : { ...l, text, render: renderCheck(text).ok ? 'ok' : 'failed', ...(fix ? { fix, edited: false } : { edited: true }) },
  )
}

/** A fix may only replace the text it started from; the line must still exist and be unchanged. */
export const fixAllowed = (line: Line | undefined, expectedText: string): boolean => line !== undefined && line.text === expectedText

const docRef = (uid: string, docId: string) => fdoc(db, 'users', uid, 'docs', docId)
const pagesOf = (uid: string, docId: string) => collection(docRef(uid, docId), 'pages')
const pageRef = (uid: string, docId: string, pageId: string) => fdoc(pagesOf(uid, docId), pageId)
const imageRef = (uid: string, docId: string, pageId: string) => fdoc(docRef(uid, docId), 'images', pageId)

const toDoc = (id: string, d: DocumentData): Doc => ({ ...(d as Doc), id, updatedAt: d.updatedAt?.toDate?.() ?? new Date() })
const toPage = (id: string, d: DocumentData): Page => ({ ...({ error: null, model: null, readMs: null, groupSuggestion: null, lines: [] } as Partial<Page>), ...d, id, createdAt: d.createdAt?.toDate?.() ?? null }) as Page

export async function createDoc(uid: string): Promise<string> {
  const ref = await addDoc(collection(db, 'users', uid, 'docs'), {
    title: '', subject: '', tags: [], titleUserSet: false, titleSource: null, pageCount: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  })
  return ref.id
}

export const listenDocs = (uid: string, cb: (docs: Doc[]) => void): Unsubscribe =>
  onSnapshot(query(collection(db, 'users', uid, 'docs'), orderBy('updatedAt', 'desc')), (s) => cb(s.docs.map((d) => toDoc(d.id, d.data()))))

export const listenDoc = (uid: string, docId: string, cb: (doc: Doc | null) => void): Unsubscribe =>
  onSnapshot(docRef(uid, docId), (s) => cb(s.exists() ? toDoc(s.id, s.data()) : null))

export const listenPages = (uid: string, docId: string, cb: (pages: Page[]) => void): Unsubscribe =>
  onSnapshot(query(pagesOf(uid, docId), orderBy('index')), (s) => cb(s.docs.map((d) => toPage(d.id, d.data()))))

export async function getImage(uid: string, docId: string, pageId: string): Promise<string> {
  return (await getDoc(imageRef(uid, docId, pageId))).data()?.jpeg as string
}

/** Reads the page; filing and grouping happen on the device that views the document (runPending). */
async function process(uid: string, docId: string, pageId: string, jpeg: string, index: number): Promise<void> {
  // Page 1 gives the document its Library thumbnail; gift cards never get a picture. updatedAt is left alone.
  const saveThumb: Parameters<typeof processPage>[0]['saveThumb'] = async (b64, meta) => {
    if (meta.docType === 'gift_card') return
    const thumb = await makeThumb('data:image/jpeg;base64,' + b64, meta.box, meta.quad)
    if (thumb) await updateDoc(docRef(uid, docId), { thumb, thumbV: THUMB_V })
  }
  let done = false
  const savePage = async (p: Partial<Page>) => {
    await updateDoc(pageRef(uid, docId, pageId), p)
    done = p.status === 'done'
  }
  try {
    await processPage({ read: readPage, repair: repairLatex, savePage, ...(index === 0 ? { saveThumb } : {}) }, jpeg)
    if (done) await refreshDoc(uid, docId).catch((e) => console.error('Refreshing the document failed', e))
    if ((await deviceStatus()) === 'available') await runPending(uid, docId)
  } catch (e) {
    console.error('Processing page failed', e)
  }
}

const busy = new Set<string>()

/** Files and groups what is still pending, using this device's Nano. One run per document at a time; best effort. */
export async function runPending(uid: string, docId: string): Promise<void> {
  if (busy.has(docId)) return
  busy.add(docId)
  try {
    const [d, ps] = await Promise.all([getDoc(docRef(uid, docId)), getDocs(query(pagesOf(uid, docId), orderBy('index')))])
    if (!d.exists()) return
    const doc = toDoc(d.id, d.data())
    const pages = ps.docs.map((p) => toPage(p.id, p.data()))
    const work = pendingWork(doc, pages)
    // setTitle runs in a transaction that ignores an automatic title once the user has typed one.
    if (work.file) await fileIfReady({ doc, pages, fileDoc, save: (next, source) => setTitle(uid, docId, next.title, next.subject, source, next) })
    if (work.group) await suggestGroup(uid, docId)
  } catch (e) {
    console.error('Filing or grouping failed', e)
  } finally {
    busy.delete(docId)
  }
}

export async function addPage(uid: string, docId: string, file: Blob, onAdded?: (pageId: string) => void): Promise<void> {
  let jpeg = await downscaleToJpeg(file)
  if (jpeg.length >= MAX_JPEG) jpeg = await downscaleToJpeg(file, 1024, 0.7)
  const tooBig = jpeg.length >= MAX_JPEG
  const pRef = fdoc(pagesOf(uid, docId))
  let index = 0
  for (let attempt = 0; ; attempt++) {
    const count = ((await getDoc(docRef(uid, docId))).data()?.pageCount as number | undefined) ?? 0
    const seen = await seenPages(uid, docId, count)
    index = nextIndex(seen.maxIndex)
    // The index is highest + 1 (pageCount can lag behind after a page moves out); retry once if a page was added meanwhile.
    const stale = await runTransaction(db, async (tx) => {
      const current = (await tx.get(docRef(uid, docId))).data()!.pageCount as number
      if (current !== count) return true
      tx.set(pRef, {
        index, status: tooBig ? 'error' : 'reading', error: tooBig ? TOO_BIG : null,
        groupSuggestion: null, lines: [], model: null, readMs: null, createdAt: serverTimestamp(),
      })
      if (!tooBig) tx.set(imageRef(uid, docId, pRef.id), { jpeg })
      tx.update(docRef(uid, docId), { pageCount: count + 1, updatedAt: serverTimestamp() })
      return false
    })
    if (!stale) break
    if (attempt === 1) throw new Error('The document changed while adding the page. Try again.')
  }
  onAdded?.(pRef.id)
  if (!tooBig) await process(uid, docId, pRef.id, jpeg, index)
}

export async function retryPage(uid: string, docId: string, pageId: string): Promise<void> {
  const jpeg = await getImage(uid, docId, pageId)
  if (!jpeg) return void (await updateDoc(pageRef(uid, docId, pageId), { status: 'error', error: TOO_BIG }))
  await updateDoc(pageRef(uid, docId, pageId), { status: 'reading', error: null, createdAt: serverTimestamp() }) // restarts the stuck-read clock
  await process(uid, docId, pageId, jpeg, ((await getDoc(pageRef(uid, docId, pageId))).data()?.index as number | undefined) ?? 1)
}

// Edits go by array index inside a transaction so a page added from the phone can't lose a laptop edit.
async function editLine(uid: string, docId: string, pageId: string, i: number, text: string, fix: Fixer | null, expectedText?: string): Promise<boolean> {
  const ref = pageRef(uid, docId, pageId)
  return runTransaction(db, async (tx) => {
    const lines = (await tx.get(ref)).data()!.lines as Line[]
    if (expectedText !== undefined && !fixAllowed(lines[i], expectedText)) return false
    tx.update(ref, { lines: lineEditPatch(lines, i, text, fix) })
    return true
  })
}

export const updateLine = async (uid: string, docId: string, pageId: string, i: number, text: string): Promise<void> => { await editLine(uid, docId, pageId, i, text, null) }
/** Returns false, writing nothing, when the line changed since `expectedText` was read. */
export const applyFix = (uid: string, docId: string, pageId: string, i: number, text: string, source: Fixer, expectedText: string) =>
  editLine(uid, docId, pageId, i, text, source, expectedText)

export async function setTitle(uid: string, docId: string, title: string, subject: string, source: Fixer | 'user', extra: { tags?: string[]; searchText?: string; fields?: Record<string, string>; paper?: Doc['paper']; docType?: DocType; labels?: string[]; fileLabels?: string[] } = {}): Promise<void> {
  const ref = docRef(uid, docId)
  await runTransaction(db, async (tx) => {
    const patch = titlePatch(toDoc(docId, (await tx.get(ref)).data()!), { title, subject, ...extra }, source)
    if (patch) tx.update(ref, { ...patch, updatedAt: serverTimestamp() })
  })
}

/** The user's "Show as" choice; null goes back to Automatic. */
export async function setDocType(uid: string, docId: string, t: DocType | null): Promise<void> {
  await updateDoc(docRef(uid, docId), { docTypeUser: t, updatedAt: serverTimestamp() })
  await refreshDoc(uid, docId).catch((e) => console.error('Refreshing the document failed', e))
}

// Key order is not stable across Firestore reads, so objects compare with sorted keys.
const stable = (v: unknown) => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x))

/** Every page of a document, in order; the scan viewer loads these only when it opens. */
export async function getPages(uid: string, docId: string): Promise<Page[]> {
  return (await getDocs(query(pagesOf(uid, docId), orderBy('index')))).docs.map((p) => toPage(p.id, p.data()))
}

/** Recomputes the doc's docType, labels and fields from its pages; writes only the keys that changed, never updatedAt. */
export async function refreshDoc(uid: string, docId: string): Promise<void> {
  // Pages are read outside the transaction (the web SDK cannot query inside one); the next refresh corrects any drift.
  const pages = (await getDocs(query(pagesOf(uid, docId), orderBy('index')))).docs.map((p) => toPage(p.id, p.data()))
  const ref = docRef(uid, docId)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists()) return
    const current = toDoc(docId, snap.data())
    const changed = Object.entries(derivedMeta(current, pages)).filter(([k, v]) => stable(current[k as keyof Doc]) !== stable(v))
    if (changed.length) tx.update(ref, Object.fromEntries(changed))
  })
}

/** Old documents: page 1 is read once more in the cloud for labels and fields only (its lines are ignored). A failed read writes nothing, so a later visit retries. */
export async function backfillMeta(uid: string, docId: string): Promise<void> {
  const first = (await getDocs(query(pagesOf(uid, docId), orderBy('index'), limit(1)))).docs[0]
  if (!first) return
  const page = toPage(first.id, first.data())
  if (!needsMeta([page])) return
  const jpeg = await getImage(uid, docId, first.id)
  if (!jpeg) return
  const r = await readPage(jpeg)
  await updateDoc(pageRef(uid, docId, first.id), { labels: r.labels, fields: r.fields, fieldsFor: [r.docType ?? page.docType ?? 'other'], ...(r.docType && !page.docType ? { docType: r.docType } : {}) })
  await refreshDoc(uid, docId)
}

/** Page 1 is read once for the chosen type; only empty keys are filled, so typed values stay. A failed read writes nothing. */
export async function fillTypedFields(uid: string, docId: string, t: DocType): Promise<void> {
  const first = (await getDocs(query(pagesOf(uid, docId), orderBy('index'), limit(1)))).docs[0]
  if (!first) return
  const jpeg = await getImage(uid, docId, first.id)
  if (!jpeg) return
  const r = await readFields(jpeg, t)
  await runTransaction(db, async (tx) => {
    const ref = pageRef(uid, docId, first.id)
    const snap = await tx.get(ref)
    if (!snap.exists()) return
    const fresh = toPage(first.id, snap.data())
    if (fieldsReadFor(fresh).includes(t)) return
    const fields = { ...fresh.fields, ...Object.fromEntries(Object.entries(r).filter(([k]) => !fresh.fields?.[k])) }
    tx.update(ref, { fields, fieldsFor: [...fieldsReadFor(fresh), t] })
  })
  await refreshDoc(uid, docId)
}

/** Moves the suggested page into its target document, then refreshes the target's metadata. */
export async function acceptGroup(uid: string, docId: string): Promise<void> {
  const target = await moveGroupPage(uid, docId)
  if (target) await refreshDoc(uid, target).catch((e) => console.error('Refreshing the document failed', e))
}

/** The user's edit of one type's fields: only the touched keys change and are recorded as the user's; other types' values stay. */
export async function setFields(uid: string, docId: string, keys: string[], next: Record<string, string>): Promise<void> {
  const ref = docRef(uid, docId)
  await runTransaction(db, async (tx) => {
    const cur = toDoc(docId, (await tx.get(ref)).data()!)
    const touched = keys.filter((k) => (next[k] ?? '') !== (cur.fields?.[k] ?? ''))
    if (!touched.length) return
    const kept = Object.fromEntries(Object.entries(cur.fields ?? {}).filter(([k]) => !touched.includes(k)))
    const set = Object.fromEntries(touched.filter((k) => k in next).map((k) => [k, next[k]]))
    tx.update(ref, { fields: cleanFields('other', { ...kept, ...set }), fieldsUserKeys: [...new Set([...userFieldKeys(cur, cardShape(cur)), ...touched])], fieldsUserSet: true, updatedAt: serverTimestamp() })
  })
}

const BATCH = 400 // Firestore allows 500 writes per batch

/** Deletes the pages and photos first, the document last: if a batch fails this rejects and the document is still there to retry. */
export async function deleteDocument(uid: string, docId: string): Promise<void> {
  const kids = (await Promise.all([getDocs(pagesOf(uid, docId)), getDocs(collection(docRef(uid, docId), 'images'))])).flatMap((s) => s.docs.map((d) => d.ref))
  for (let i = 0; i < kids.length; i += BATCH) {
    const batch = writeBatch(db)
    kids.slice(i, i + BATCH).forEach((r) => batch.delete(r))
    await batch.commit()
  }
  await deleteDoc(docRef(uid, docId))
  forgetThumb(uid, docId)
}
