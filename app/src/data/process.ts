import { collection, doc as fdoc, getDoc, getDocs, limit, orderBy, query, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '@/firebase'
import { continuesDoc, type fileDoc as fileDocAi } from '@/ai/library'
import type { readPage } from '@/ai/read'
import type { repairLatex } from '@/ai/repair'
import { effectiveType, maskDigits } from '@/lib/doctype'
import type { Box, Doc, DocType, Line, Page, Quad } from '@/lib/types'

export const MAX_LINES = 400 // firestore.rules limit on pages.lines

type Source = 'device' | 'cloud'
type TitleNext = { title: string; subject: string; tags?: string[]; searchText?: string; fields?: Record<string, string>; paper?: Doc['paper']; docType?: DocType }

export async function processPage(
  deps: { read: typeof readPage; repair: typeof repairLatex; savePage: (patch: Partial<Page>) => Promise<void>; saveThumb?: (photoBase64: string, meta: { docType: DocType | null; box: Box | null; quad: Quad | null }) => Promise<void> },
  jpegBase64: string,
): Promise<void> {
  try {
    const { lines, ms, model, docType, box, quad, paperColor, ruling } = await deps.read(jpegBase64)
    if (lines.length > MAX_LINES) throw new Error(`The page has ${lines.length} lines; the limit is ${MAX_LINES}.`)
    const fixed = await Promise.all(
      lines.map(async (l) => {
        if (l.render !== 'failed') return l
        const r = await deps.repair(l.text, 'render failed')
        return r ? { ...l, text: r.text, render: 'ok' as const, fix: r.source } : l
      }),
    )
    await deps.savePage({ status: 'done', lines: fixed, model, readMs: ms, ...(docType ? { docType } : {}), ...(box ? { box } : {}), ...(quad ? { quad } : {}), ...(paperColor ? { paperColor } : {}), ...(ruling ? { ruling } : {}) })
    await deps.saveThumb?.(jpegBase64, { docType: docType ?? null, box: box ?? null, quad: quad ?? null }).catch(() => {}) // a missing thumbnail never fails the read
  } catch (e) {
    await deps.savePage({ status: 'error', error: e instanceof Error ? e.message : String(e) })
  }
}

/** Null when the user already set the title and the change is automatic. Fields are left out once the user edited them. */
export function titlePatch(current: Doc, next: TitleNext, source: Source | 'user') {
  if (current.titleUserSet && source !== 'user') return null
  const { fields, ...rest } = next
  return { ...rest, ...(fields && !current.fieldsUserSet ? { fields } : {}), titleSource: source, ...(source === 'user' ? { titleUserSet: true } : {}) }
}

/** First 600 characters of every line, so search can see totals and other page text. Card numbers and PINs are masked before they are stored. */
export const searchTextOf = (pages: Page[]): string => maskDigits(pages.flatMap((p) => p.lines.map((l) => l.text)).join(' ')).slice(0, 600)

/** Paper traits of the lowest-index done page, null fields dropped; undefined when it has none. Copied onto the doc at filing. */
export function paperOf(pages: Page[]): Doc['paper'] | undefined {
  const first = pages.filter((p) => p.status === 'done').sort((a, b) => a.index - b.index)[0]
  const paper = { ...(first?.paperColor ? { color: first.paperColor } : {}), ...(first?.ruling ? { ruling: first.ruling } : {}) }
  return paper.color || paper.ruling ? paper : undefined
}

/** What the viewing device still has to do: file a finished, untitled document; check a lone page for a group. */
export function pendingWork(doc: Doc, pages: Page[]): { file: boolean; group: boolean } {
  const done = pages.length > 0 && pages.every((p) => p.status === 'done')
  return {
    file: done && doc.titleSource === null && !doc.titleUserSet,
    group: pages.length === 1 && pages[0].status === 'done' && !pages[0].groupSuggestion && !pages[0].groupChecked,
  }
}

/** Delay before running pending work: now when Nano is on; 30 s when there is none, so a laptop with Nano can file a phone snap first; null means wait. */
export const pendingDelayMs = (device: string, resolved: boolean): number | null => (device === 'on' ? 0 : resolved && device === 'unavailable' ? 30_000 : null)

/** `save` must go through the setTitle transaction, which re-checks titleUserSet on fresh data. */
export async function fileIfReady(deps: {
  doc: Doc
  pages: Page[]
  fileDoc: typeof fileDocAi
  save: (next: Required<Omit<TitleNext, 'paper' | 'docType'>> & Pick<TitleNext, 'paper' | 'docType'>, source: Source) => Promise<void>
}): Promise<void> {
  const { doc, pages } = deps
  if (doc.titleUserSet || !pages.length || pages.some((p) => p.status !== 'done')) return
  const r = await deps.fileDoc(pages.flatMap((p) => p.lines), effectiveType(doc, pages)).catch(() => null) // no usable title: keep the existing one
  const paper = paperOf(pages)
  const docType = pages.filter((p) => p.status === 'done').sort((a, b) => a.index - b.index)[0]?.docType // page 1's detected type
  if (r) await deps.save({ title: r.title, subject: r.subject, tags: r.tags, fields: r.fields, searchText: searchTextOf(pages), ...(paper ? { paper } : {}), ...(docType ? { docType } : {}) }, r.source)
}

export async function pickGroup(
  candidates: { docId: string; title: string; tail: string }[],
  head: string,
  ask: typeof continuesDoc,
): Promise<{ docId: string; title: string; source: Source } | null> {
  for (const c of candidates) {
    const r = await ask(c.title, c.tail, head)
    if (r.yes) return { docId: c.docId, title: c.title, source: r.source }
  }
  return null
}

const text = (lines: Line[]) => lines.map((l) => l.text).join('\n')
const docs = (uid: string) => collection(db, 'users', uid, 'docs')
const pagesOf = (uid: string, docId: string) => collection(db, 'users', uid, 'docs', docId, 'pages')

export async function suggestGroup(uid: string, docId: string): Promise<void> {
  const [mine, recent] = await Promise.all([getDocs(pagesOf(uid, docId)), getDocs(query(docs(uid), orderBy('updatedAt', 'desc'), limit(4)))])
  const page = mine.docs[0]
  if (mine.size !== 1 || !page) return
  const others = recent.docs.filter((d) => d.id !== docId).slice(0, 3)
  const found = await Promise.all(
    others.map(async (d) => {
      const last = (await getDocs(query(pagesOf(uid, d.id), orderBy('index', 'desc'), limit(1)))).docs[0]
      return last ? { docId: d.id, title: d.data().title as string, tail: text(last.data().lines).slice(-300), pageNumber: (d.data().pageCount as number) + 1 } : null
    }),
  )
  const candidates = found.filter((c) => c !== null)
  const hit = await pickGroup(candidates, text(page.data().lines).slice(0, 300), continuesDoc)
  if (!hit) return void (await updateDoc(page.ref, { groupChecked: true })) // checked: dismiss or no match must not loop
  const pageNumber = candidates.find((c) => c.docId === hit.docId)!.pageNumber
  await updateDoc(page.ref, { groupSuggestion: { ...hit, pageNumber }, groupChecked: true })
}

async function suggestedPage(uid: string, docId: string) {
  return (await getDocs(pagesOf(uid, docId))).docs.find((d) => d.data().groupSuggestion)
}

export const nextIndex = (maxIndex: number | null): number => (maxIndex === null ? 0 : maxIndex + 1)

/** Highest page index and page count of a doc, read before a transaction that adds a page to it. */
export async function seenPages(uid: string, docId: string, count: number) {
  const top = (await getDocs(query(pagesOf(uid, docId), orderBy('index', 'desc'), limit(1)))).docs[0]
  return { maxIndex: top ? (top.data().index as number) : null, count }
}

/** Decides what accepting a suggestion does, from the freshly read source and target docs. */
export function acceptPlan(src: { pageCount: number }, dst: { pageCount: number } | null, seen: { maxIndex: number | null; count: number }) {
  if (!dst) return { action: 'clear' as const }
  if (dst.pageCount !== seen.count) return { action: 'stale' as const }
  return { action: 'move' as const, index: nextIndex(seen.maxIndex), deleteSource: src.pageCount <= 1, srcCount: Math.max(src.pageCount - 1, 0) }
}

export async function acceptGroup(uid: string, docId: string): Promise<void> {
  const found = await suggestedPage(uid, docId)
  if (!found) return
  const srcDoc = fdoc(db, 'users', uid, 'docs', docId)
  const srcImg = fdoc(srcDoc, 'images', found.id)
  const targetId = found.data().groupSuggestion.docId as string
  const dstDoc = fdoc(db, 'users', uid, 'docs', targetId)
  for (let attempt = 0; attempt < 2; attempt++) {
    const count = ((await getDoc(dstDoc)).data()?.pageCount as number | undefined) ?? 0
    const seen = await seenPages(uid, targetId, count)
    const stale = await runTransaction(db, async (tx) => {
      // Everything is read inside the transaction so a concurrent line edit or added page is never overwritten.
      const [page, img, src, dst] = await Promise.all([tx.get(found.ref), tx.get(srcImg), tx.get(srcDoc), tx.get(dstDoc)])
      if (!page.exists() || !src.exists() || !page.data().groupSuggestion) return false
      const plan = acceptPlan(src.data() as { pageCount: number }, dst.exists() ? (dst.data() as { pageCount: number }) : null, seen)
      if (plan.action === 'stale') return true
      if (plan.action === 'clear') {
        tx.update(found.ref, { groupSuggestion: null })
        return false
      }
      tx.set(fdoc(dstDoc, 'pages', page.id), { ...page.data(), index: plan.index, groupSuggestion: null })
      if (img.exists()) {
        tx.set(fdoc(dstDoc, 'images', page.id), img.data())
        tx.delete(srcImg)
      }
      tx.update(dstDoc, { pageCount: count + 1, updatedAt: serverTimestamp() })
      tx.delete(page.ref)
      if (plan.deleteSource) tx.delete(srcDoc)
      else tx.update(srcDoc, { pageCount: plan.srcCount })
      return false
    })
    if (!stale) return // otherwise retry once; after that the suggestion stays intact
  }
}

export async function dismissGroup(uid: string, docId: string): Promise<void> {
  const page = await suggestedPage(uid, docId)
  if (page) await updateDoc(page.ref, { groupSuggestion: null })
}
