import { PAPER_COLORS, RULINGS, type PaperColor, type Ruling } from './paper'
import { parseQuad } from './quad'
import type { Box, Doc, DocType, Line, Page, Quad } from './types'

export const DOC_TYPES: readonly DocType[] = ['sticky_note', 'receipt', 'homework', 'gift_card', 'ticket_or_pass', 'other']

export const TYPE_LABEL: Record<DocType, string> = {
  sticky_note: 'Sticky note',
  receipt: 'Receipt',
  homework: 'Homework',
  gift_card: 'Gift card',
  ticket_or_pass: 'Pass or ticket',
  other: 'Other',
}

const clamp = (n: number) => Math.round(Math.min(1000, Math.max(0, n)))

/** The page type, item box and page corners from the cloud read reply. Never throws; anything unusable is null. */
export function parseReadMeta(json: string): { docType: DocType | null; box: Box | null; quad: Quad | null; paperColor: PaperColor | null; ruling: Ruling | null; labels: string[]; fields: Record<string, string> } {
  let o: unknown
  try {
    o = JSON.parse(json)
  } catch {
    return { docType: null, box: null, quad: null, paperColor: null, ruling: null, labels: [], fields: {} }
  }
  const r = (o && typeof o === 'object' ? o : {}) as { docType?: unknown; box?: unknown; quad?: unknown; paperColor?: unknown; ruling?: unknown; labels?: unknown; fields?: unknown }
  const docType = DOC_TYPES.find((t) => t === r.docType) ?? null
  let box: Box | null = null
  if (Array.isArray(r.box) && r.box.length === 4 && r.box.every((n) => typeof n === 'number' && Number.isFinite(n))) {
    const [a, b, c, d] = r.box.map(clamp)
    if (a < c && b < d) box = [a, b, c, d]
  }
  return {
    docType,
    box,
    quad: parseQuad(r.quad),
    paperColor: PAPER_COLORS.find((c) => c === r.paperColor) ?? null,
    ruling: RULINGS.find((x) => x === r.ruling) ?? null,
    labels: cleanLabels(r.labels, 50),
    fields: cleanFields(docType ?? 'other', pickFields(r.fields)),
  }
}

/** Only the known field keys of a model object; anything else is {}. */
const pickFields = (raw: unknown): Record<string, string> =>
  raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.fromEntries(ALL_FIELD_KEYS.filter((k) => k in raw).map((k) => [k, (raw as Record<string, string>)[k]])) : {}

/** The typed field read reply: only the keys of type t, cleaned. Never throws; anything unusable is {}. */
export function parseFields(json: string, t: DocType): Record<string, string> {
  let o: unknown
  try {
    o = JSON.parse(json)
  } catch {
    return {}
  }
  const keys = FIELD_KEYS[t]
  return cleanFields(t, Object.fromEntries(Object.entries(pickFields(o)).filter(([k]) => keys.includes(k))))
}

/** Model or tag text to search labels: strings only, digits masked, lowercase, 1 to 40 chars, nothing that held a card number or PIN, de-duplicated, at most max. Never throws. */
export function cleanLabels(raw: unknown, max: number): string[] {
  if (!Array.isArray(raw)) return []
  const out = new Set<string>()
  for (const v of raw) {
    if (out.size >= max) break
    if (typeof v !== 'string') continue
    const label = maskDigits(v).toLowerCase().replace(/\s+/g, ' ').trim()
    if (label && label.length <= 40 && !label.includes('•')) out.add(label)
  }
  return [...out]
}

// Whole words, so "Passage" is not a pass. Order follows the spec.
const KEYWORDS: [RegExp, DocType][] = [
  [/\breceipts?\b/i, 'receipt'],
  [/\b(worksheets?|homework)\b/i, 'homework'],
  [/\bsticky\b/i, 'sticky_note'],
  [/\bgift cards?\b/i, 'gift_card'],
  [/\b(tickets?|pass(es)?)\b/i, 'ticket_or_pass'],
]

export const keywordType = (subject: string): DocType | null => KEYWORDS.find(([re]) => re.test(subject ?? ''))?.[1] ?? null

/** Steps 2 to 4: the first page's type once it is read, else the subject keyword, else a keyword in page 1's labels, else other. */
export function detectedType(pages: Page[], subject: string): DocType {
  const first = pages.reduce<Page | undefined>((a, p) => (!a || p.index < a.index ? p : a), undefined)
  const fromPage = first?.status === 'done' ? DOC_TYPES.find((t) => t === first.docType) : undefined
  return fromPage ?? keywordType(subject) ?? keywordType((first?.labels ?? []).join(' ')) ?? 'other'
}

/** Search words every document of a type gets as hidden labels. */
export const TYPE_WORDS: Record<DocType, string[]> = {
  ticket_or_pass: ['ticket', 'pass', 'admission', 'entry', 'event'],
  receipt: ['receipt', 'purchase', 'store', 'bill'],
  homework: ['homework', 'worksheet', 'assignment', 'school'],
  gift_card: ['gift card', 'card', 'balance'],
  sticky_note: ['sticky note', 'note', 'reminder'],
  other: [],
}

/** The type as a filing subject, used when Nano gives no Type line. */
export const TYPE_NAME: Record<DocType, string> = { homework: 'Worksheet', receipt: 'Receipt', ticket_or_pass: 'Ticket', gift_card: 'Gift card', sticky_note: 'Sticky note', other: '' }

/** The user's "Show as" choice wins; it is never overwritten by a page read. */
/** The shape a library card takes: the chosen type, else the read type, else one guessed from the subject. */
export const cardShape = (doc: Doc): DocType => doc.docTypeUser ?? doc.docType ?? detectedType([], doc.subject)

export const effectiveType = (doc: Doc, pages: Page[]): DocType => doc.docTypeUser ?? detectedType(pages, doc.subject)

const LOOSE: DocType[] = ['homework', 'other']

/** Types one document's pages can share: the same type, or homework and other, which are often misread as each other. */
export const sameKind = (a: DocType, b: DocType): boolean => a === b || (LOOSE.includes(a) && LOOSE.includes(b))

/** Whether a page could continue a document at all, before Nano is asked. Homework and other need 2 shared labels beyond type words. */
export function plausibleGroup(a: { type: DocType; labels: string[] }, b: { type: DocType; labels: string[] }): boolean {
  if (!sameKind(a.type, b.type)) return false
  if (!LOOSE.includes(a.type)) return true
  const typeWords = new Set([...TYPE_WORDS[a.type], ...TYPE_WORDS[b.type]])
  return a.labels.filter((l) => !typeWords.has(l) && b.labels.includes(l)).length >= 2
}

/** The filing subject for a type: its name for fixed-shape types, so Nano never contradicts the read; else the given subject. */
export const subjectFor = (t: DocType, subject: string): string => (LOOSE.includes(t) ? subject : TYPE_NAME[t])

/** The subject to show: one the user typed always; else subjectFor the card's type. */
export const shownSubject = (doc: Doc): string => (doc.titleUserSet ? doc.subject : subjectFor(cardShape(doc), doc.subject))

/** The fields filing asks for, per type. The keys are the labels. */
export const FIELD_KEYS: Record<DocType, string[]> = {
  homework: ['Subject', 'Assignment'],
  gift_card: ['Store', 'Balance', 'Expiry'],
  ticket_or_pass: ['Event', 'Date', 'Time', 'Seat'],
  receipt: ['Store', 'Date', 'Total'],
  sticky_note: [],
  other: [],
}

/** Every field key any type uses, once each. */
export const ALL_FIELD_KEYS: string[] = [...new Set(Object.values(FIELD_KEYS).flat())]

const MAX_FIELDS = 12 // firestore.rules limit on docs.fields
// 8 or more digits with up to two spaces, NBSPs, dots or dashes between them. Bounded and unambiguous, so no ReDoS.
const LONG_NUMBER = /\d(?:[ \u00a0.-]{0,2}\d){7,}/
const PIN = /\bpin\b\W*\d/i

/** Keys the user typed or cleared. Legacy docs only have the all-or-nothing flag: every key of the type (all types when unknown) and every stored key count as the user's, so a cleared field stays cleared. */
export const userFieldKeys = (doc: Doc, type?: DocType): string[] =>
  doc.fieldsUserKeys ?? (doc.fieldsUserSet ? [...new Set([...(type ? FIELD_KEYS[type] : ALL_FIELD_KEYS), ...Object.keys(doc.fields ?? {})])] : [])

/** Model or user text to storable fields. Strings only, trimmed to 120, "unknown" and empty dropped, at most 12 keys. A gift card never keeps a card number or PIN. Never throws. */
export function cleanFields(type: DocType, raw: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [k, v] of Object.entries(raw)) {
    if (Object.keys(out).length >= MAX_FIELDS) break
    if (typeof v !== 'string') continue
    const value = v.replace(/\s+/g, ' ').trim().slice(0, 120)
    if (!value || /^unknown\W*$/i.test(value)) continue
    if (type === 'gift_card' && (LONG_NUMBER.test(value) || PIN.test(value))) continue
    out[k] = value
  }
  return out
}

/** Homework: distinct non-empty labels, and those with at least one non-blank handwritten line. Computed, never from the model. */
export function questionsAnswered(pages: Page[]): { answered: number; total: number } {
  const labels = new Set<string>()
  const answered = new Set<string>()
  for (const l of pages.flatMap((p) => p.lines)) {
    if (!l.label) continue
    labels.add(l.label)
    if (l.kind === 'handwritten' && l.text.trim()) answered.add(l.label)
  }
  return { answered: answered.size, total: labels.size }
}

const PRICE_ROW = /^.* \| .*\d+[.,]\d{2}\s*$/
const SUMMARY_ROW = /^\s*(sub\s*-?\s*total|total|tax|vat|tip|change|balance|cash|amount)\b/i

/** Receipt: table rows that end in a price, not counting the totals rows. Computed, never from the model. */
export const receiptItemCount = (lines: Line[]): number => lines.filter((l) => PRICE_ROW.test(l.text) && !SUMMARY_ROW.test(l.text)).length

/** The receipt's item count as read-only text, like "3 items". */
export const itemsText = (pages: Page[]): string => { const n = receiptItemCount(pages.flatMap((p) => p.lines)); return `${n} ${n === 1 ? 'item' : 'items'}` }

const RUN = new RegExp(LONG_NUMBER.source, 'g')
const PIN_DIGITS = /(\bpin\b:?\s*)\d(?: ?\d)*/gi // also digits spaced one by one, like 4 8 2 1
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** Hides card numbers and PINs: a run of 8 or more digits keeps only its last 4, digits after "PIN" all go. Phone numbers of 8 or more digits are masked too. Pure. */
export function maskDigits(text: string): string {
  return text
    .replace(PIN_DIGITS, (m, head: string) => head + m.slice(head.length).replace(/\d/g, '•'))
    .replace(RUN, (m) => {
      if (ISO_DATE.test(m)) return m
      let hide = m.replace(/\D/g, '').length - 4
      return m.replace(/\d/g, (d) => (hide-- > 0 ? '•' : d))
    })
}
