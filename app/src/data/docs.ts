import {
  addDoc, collection, doc as fdoc, getDoc, getDocs, onSnapshot, orderBy, query, runTransaction, serverTimestamp, updateDoc,
  type DocumentData, type Unsubscribe,
} from 'firebase/firestore'
import { db } from '@/firebase'
import { fileDoc } from '@/ai/library'
import { readPage } from '@/ai/read'
import { repairLatex } from '@/ai/repair'
import { downscaleToJpeg } from '@/lib/image'
import { renderCheck } from '@/lib/latex'
import type { Doc, Line, Page } from '@/lib/types'
import { fileIfReady, nextIndex, processPage, seenPages, suggestGroup, titlePatch } from './process'

export { acceptGroup, dismissGroup, titlePatch } from './process'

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
const toPage = (id: string, d: DocumentData): Page => ({ ...({ error: null, model: null, readMs: null, groupSuggestion: null, lines: [] } as Partial<Page>), ...d, id }) as Page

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

/** Reads the page, then files the doc and looks for a group once everything is done. */
async function process(uid: string, docId: string, pageId: string, jpeg: string): Promise<void> {
  try {
    await run(uid, docId, pageId, jpeg)
  } catch (e) {
    console.error('Processing page failed', e)
  }
}

async function run(uid: string, docId: string, pageId: string, jpeg: string): Promise<void> {
  await processPage({ read: readPage, repair: repairLatex, savePage: (p) => updateDoc(pageRef(uid, docId, pageId), p) }, jpeg)
  try {
    const [d, ps] = await Promise.all([getDoc(docRef(uid, docId)), getDocs(query(pagesOf(uid, docId), orderBy('index')))])
    const pages = ps.docs.map((p) => toPage(p.id, p.data()))
    if (!d.exists() || !pages.length) return
    await fileIfReady({ doc: toDoc(d.id, d.data()), pages, fileDoc, save: (p) => updateDoc(docRef(uid, docId), { ...p, updatedAt: serverTimestamp() }) })
    if (pages.length === 1 && pages[0].status === 'done') await suggestGroup(uid, docId)
  } catch {
    // Filing and grouping are best-effort; the page itself is already saved.
  }
}

export async function addPage(uid: string, docId: string, file: Blob): Promise<void> {
  let jpeg = await downscaleToJpeg(file)
  if (jpeg.length >= MAX_JPEG) jpeg = await downscaleToJpeg(file, 1024, 0.7)
  const tooBig = jpeg.length >= MAX_JPEG
  const pRef = fdoc(pagesOf(uid, docId))
  for (let attempt = 0; ; attempt++) {
    const count = ((await getDoc(docRef(uid, docId))).data()?.pageCount as number | undefined) ?? 0
    const seen = await seenPages(uid, docId, count)
    // The index is highest + 1 (pageCount can lag behind after a page moves out); retry once if a page was added meanwhile.
    const stale = await runTransaction(db, async (tx) => {
      const current = (await tx.get(docRef(uid, docId))).data()!.pageCount as number
      if (current !== count) return true
      tx.set(pRef, {
        index: nextIndex(seen.maxIndex), status: tooBig ? 'error' : 'reading', error: tooBig ? TOO_BIG : null,
        groupSuggestion: null, lines: [], model: null, readMs: null, createdAt: serverTimestamp(),
      })
      if (!tooBig) tx.set(imageRef(uid, docId, pRef.id), { jpeg })
      tx.update(docRef(uid, docId), { pageCount: count + 1, updatedAt: serverTimestamp() })
      return false
    })
    if (!stale) break
    if (attempt === 1) throw new Error('The document changed while adding the page. Try again.')
  }
  if (!tooBig) await process(uid, docId, pRef.id, jpeg)
}

export async function retryPage(uid: string, docId: string, pageId: string): Promise<void> {
  const jpeg = await getImage(uid, docId, pageId)
  if (!jpeg) return void (await updateDoc(pageRef(uid, docId, pageId), { status: 'error', error: TOO_BIG }))
  await updateDoc(pageRef(uid, docId, pageId), { status: 'reading', error: null })
  await process(uid, docId, pageId, jpeg)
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

export async function setTitle(uid: string, docId: string, title: string, subject: string, source: Fixer | 'user'): Promise<void> {
  const ref = docRef(uid, docId)
  await runTransaction(db, async (tx) => {
    const patch = titlePatch(toDoc(docId, (await tx.get(ref)).data()!), { title, subject }, source)
    if (patch) tx.update(ref, { ...patch, updatedAt: serverTimestamp() })
  })
}
