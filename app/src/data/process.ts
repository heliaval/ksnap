import { collection, doc as fdoc, getDoc, getDocs, limit, orderBy, query, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '@/firebase'
import { continuesDoc, type fileDoc as fileDocAi } from '@/ai/library'
import type { readPage } from '@/ai/read'
import type { repairLatex } from '@/ai/repair'
import { cardShape, cleanFields, cleanLabels, detectedType, effectiveType, FIELD_KEYS, maskDigits, plausibleGroup, subjectFor, TYPE_WORDS, userFieldKeys } from '@/lib/doctype'
import type { Box, Doc, DocType, Line, Page, Quad } from '@/lib/types'

export const MAX_LINES = 400 // firestore.rules limit on pages.lines

type Source = 'device' | 'cloud'
type TitleNext = { title: string; subject: string; tags?: string[]; searchText?: string; fields?: Record<string, string>; paper?: Doc['paper']; docType?: DocType; labels?: string[]; fileLabels?: string[] }

export async function processPage(
  deps: { read: typeof readPage; repair: typeof repairLatex; savePage: (patch: Partial<Page>) => Promise<void>; saveThumb?: (photoBase64: string, meta: { docType: DocType | null; box: Box | null; quad: Quad | null }) => Promise<void> },
  jpegBase64: string,
): Promise<void> {
  try {
    const { lines, ms, model, docType, box, quad, paperColor, ruling, labels, fields } = await deps.read(jpegBase64)
    if (lines.length > MAX_LINES) throw new Error(`The page has ${lines.length} lines; the limit is ${MAX_LINES}.`)
    const fixed = await Promise.all(
      lines.map(async (l) => {
        if (l.render !== 'failed') return l
        const r = await deps.repair(l.text, 'render failed')
        return r ? { ...l, text: r.text, render: 'ok' as const, fix: r.source } : l
      }),
    )
    await deps.savePage({ status: 'done', lines: fixed, model, readMs: ms, ...(docType ? { docType } : {}), ...(box ? { box } : {}), ...(quad ? { quad } : {}), ...(paperColor ? { paperColor } : {}), ...(ruling ? { ruling } : {}), ...(labels?.length ? { labels } : {}), ...(fields && Object.keys(fields).length ? { fields } : {}), fieldsFor: [docType ?? 'other'] })
    await deps.saveThumb?.(jpegBase64, { docType: docType ?? null, box: box ?? null, quad: quad ?? null }).catch(() => {}) // a missing thumbnail never fails the read
  } catch (e) {
    await deps.savePage({ status: 'error', error: e instanceof Error ? e.message : String(e) })
  }
}

/** Null when the user already set the title and the change is automatic. Fields keep the user's values for the keys they set. */
export function titlePatch(current: Doc, next: TitleNext, source: Source | 'user') {
  if (current.titleUserSet && source !== 'user') return null
  const { fields, ...rest } = next
  const user = userFieldKeys(current)
  const kept = fields && { ...Object.fromEntries(Object.entries(fields).filter(([k]) => !user.includes(k))), ...Object.fromEntries(user.filter((k) => current.fields?.[k]).map((k) => [k, current.fields![k]])) }
  return { ...rest, ...(kept ? { fields: kept } : {}), titleSource: source, ...(source === 'user' ? { titleUserSet: true } : {}) }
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

/** A document read before labels existed: its first page is done and has no labels key yet (an empty list counts as backfilled). */
export function needsMeta(pages: Page[]): boolean {
  const first = pages.reduce<Page | undefined>((a, p) => (!a || p.index < a.index ? p : a), undefined)
  return first?.status === 'done' && first.labels === undefined
}

/** The types whose fields were already asked for this page; a legacy page counts as its own type. */
export const fieldsReadFor = (page: Page): DocType[] => page.fieldsFor ?? [page.docType ?? 'other']

/** The type whose empty fields still need one typed cloud read, or null. Pure. */
export function typedFieldsWanted(doc: Doc, pages: Page[]): DocType | null {
  const first = pages.reduce<Page | undefined>((a, p) => (!a || p.index < a.index ? p : a), undefined)
  if (!first || first.status !== 'done' || needsMeta(pages)) return null
  const t = effectiveType(doc, pages)
  const keys = FIELD_KEYS[t]
  if (!keys.length || fieldsReadFor(first).includes(t)) return null
  if (keys.some((k) => first.fields?.[k] || doc.fields?.[k])) return null
  const user = userFieldKeys(doc, t)
  return keys.every((k) => user.includes(k)) ? null : t
}

/** The one place doc-level docType, labels and fields are computed. Never the user's Show as choice or user-set fields. Pure. */
export function derivedMeta(doc: Doc, pages: Page[]): { docType: DocType; labels: string[]; fields: Record<string, string> } {
  const sorted = [...pages].sort((a, b) => a.index - b.index)
  const t = effectiveType(doc, pages)
  const labels = cleanLabels([...doc.tags, ...(doc.fileLabels ?? []), ...sorted.flatMap((p) => p.labels ?? []), ...TYPE_WORDS[t]], 150)
  const user = userFieldKeys(doc, t)
  const page1 = sorted[0]?.fields
  const base = page1 && Object.keys(page1).length ? page1 : (doc.fields ?? {}) // page 1's read wins whole; older docs without it keep theirs
  const picked = [...FIELD_KEYS[t].filter((k) => !user.includes(k) && k in base).map((k) => [k, base[k]]), ...user.filter((k) => doc.fields?.[k]).map((k) => [k, doc.fields![k]])]
  const fields = cleanFields(t, Object.fromEntries(picked))
  return { docType: detectedType(pages, doc.subject), labels, fields }
}

/** `save` must go through the setTitle transaction, which re-checks titleUserSet on fresh data. */
export async function fileIfReady(deps: {
  doc: Doc
  pages: Page[]
  fileDoc: typeof fileDocAi
  save: (next: Required<Omit<TitleNext, 'paper' | 'fields' | 'fileLabels'>> & Pick<TitleNext, 'paper' | 'fields' | 'fileLabels'>, source: Source) => Promise<void>
}): Promise<void> {
  const { doc, pages } = deps
  if (doc.titleUserSet || !pages.length || pages.some((p) => p.status !== 'done')) return
  const page1 = pages.reduce((a, p) => (p.index < a.index ? p : a))
  const r = await deps.fileDoc(pages.flatMap((p) => p.lines), { docType: page1.docType ?? null, labels: page1.labels ?? [] }).catch(() => null) // no usable title: keep the existing one
  if (!r) return
  const paper = paperOf(pages)
  const filed = { ...doc, tags: r.tags, subject: r.subject, fileLabels: r.labels }
  const subject = subjectFor(effectiveType(filed, pages), r.subject)
  const meta = derivedMeta(filed, pages)
  await deps.save({ title: r.title, subject, tags: r.tags, fileLabels: r.labels, searchText: searchTextOf(pages), ...(paper ? { paper } : {}), ...meta }, r.source)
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
  const mineMeta = { type: page.data().docType ?? 'other', labels: page.data().labels ?? [] }
  const fits = (i: number) => plausibleGroup(mineMeta, { type: cardShape(others[i].data() as Doc), labels: others[i].data().labels ?? [] })
  const candidates = found.filter((c, i) => c !== null && fits(i)) as NonNullable<(typeof found)[number]>[]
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

/** Moves the suggested page; returns the target doc id when it moved, else null. */
export async function acceptGroup(uid: string, docId: string): Promise<string | null> {
  const found = await suggestedPage(uid, docId)
  if (!found) return null
  const srcDoc = fdoc(db, 'users', uid, 'docs', docId)
  const srcImg = fdoc(srcDoc, 'images', found.id)
  const targetId = found.data().groupSuggestion.docId as string
  const dstDoc = fdoc(db, 'users', uid, 'docs', targetId)
  for (let attempt = 0; attempt < 2; attempt++) {
    const count = ((await getDoc(dstDoc)).data()?.pageCount as number | undefined) ?? 0
    const seen = await seenPages(uid, targetId, count)
    const moved = await runTransaction(db, async (tx): Promise<boolean | null> => {
      // Everything is read inside the transaction so a concurrent line edit or added page is never overwritten.
      const [page, img, src, dst] = await Promise.all([tx.get(found.ref), tx.get(srcImg), tx.get(srcDoc), tx.get(dstDoc)])
      if (!page.exists() || !src.exists() || !page.data().groupSuggestion) return false
      const plan = acceptPlan(src.data() as { pageCount: number }, dst.exists() ? (dst.data() as { pageCount: number }) : null, seen)
      if (plan.action === 'stale') return null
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
      return true
    })
    if (moved !== null) return moved ? targetId : null // stale (null): retry once; after that the suggestion stays intact
  }
  return null
}

export async function dismissGroup(uid: string, docId: string): Promise<void> {
  const page = await suggestedPage(uid, docId)
  if (page) await updateDoc(page.ref, { groupSuggestion: null })
}
