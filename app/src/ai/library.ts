import { InferenceMode } from 'firebase/ai'
import { getSetting } from '@/firebase'
import { cardShape, cleanLabels, maskDigits, TYPE_NAME, TYPE_WORDS } from '@/lib/doctype'
import type { Doc, DocType, Line } from '@/lib/types'
import { fill, GROUP_PROMPT, SEARCH_PROMPT, TITLE_TAIL } from './prompts'
import { run, type Source } from './run'

const ask = (prompt: string, opts?: { deviceMs?: number; cloudMs?: number }) => run(InferenceMode.PREFER_ON_DEVICE, prompt, opts)

const KEY = /^(title|type|category|kind|tags|labels|keywords)(?:\s*:|\s+[-–—](?=\s|$))\s*(.*)$/i
const ALIAS: Record<string, string> = { category: 'type', kind: 'type', keywords: 'labels' }

/** Reads Title/Type/Tags/Labels from a messy reply: code fences, bullets, numbering, ** and # are ignored, a value may sit on the next line, " / " splits lines. Without a Title line: first line = title, second = type, third = tags, after any leading lines ending in ":". Exported for tests. */
export function parseFiling(text: string): { title: string; subject: string; tags: string; labels: string } {
  const rows = text
    .replace(/^```.*$/gm, '')
    .split(/\n| \/ /)
    .map((r) => r.replace(/\*\*/g, '').replace(/^(?:[\s>*#`-]|\d+[.)](?=\s))+/, '').trim())
    .filter(Boolean)
  const got: Record<string, string> = {}
  const unlabelled: string[] = []
  for (let i = 0; i < rows.length; i++) {
    const m = KEY.exec(rows[i])
    if (!m) { unlabelled.push(rows[i]); continue }
    const key = ALIAS[m[1].toLowerCase()] ?? m[1].toLowerCase()
    let value = m[2].trim()
    if (!value && i + 1 < rows.length && !KEY.test(rows[i + 1])) value = rows[++i]
    got[key] ??= value
  }
  const positional = got.title === undefined
  while (unlabelled[0]?.endsWith(':')) unlabelled.shift() // a preamble like "Sure, here it is:"
  return {
    title: (got.title ?? unlabelled[0] ?? '').replace(/^["*\s]+|["*\s]+$/g, ''),
    subject: got.type ?? (positional ? unlabelled[1] : '') ?? '',
    tags: got.tags ?? (positional ? unlabelled[2] : '') ?? '',
    labels: got.labels ?? '',
  }
}

const list = (s: string) => s.split(',').map((t) => t.trim().replace(/^#/, ''))

/** Auto-filing: title, type, tags and up to 15 search labels, from the text plus page 1's read as a hint. Fields come from the cloud page read. An empty title is asked once more, then throws so callers keep the existing title. */
export async function fileDoc(
  lines: Line[],
  hint?: { docType?: DocType | null; labels?: string[] },
): Promise<{ title: string; subject: string; tags: string[]; labels: string[]; source: Source }> {
  const tpl = getSetting('title_prompt')
  const hintText = hint?.docType || hint?.labels?.length ? `type: ${hint.docType ?? 'unknown'}; labels: ${(hint.labels ?? []).slice(0, 15).join(', ')}` : 'none'
  const prompt = fill(tpl.includes('{text}') ? tpl : tpl + TITLE_TAIL, { hint: hintText, text: lines.map((l) => l.text).join('\n').slice(0, 3000) })
  for (let attempt = 0; attempt < 2; attempt++) {
    const { text, source } = await ask(prompt)
    const r = parseFiling(text)
    if (!r.title) continue
    // A card number or PIN never lands in the title, subject, tags or labels.
    const subject = r.subject || TYPE_NAME[hint?.docType ?? 'other']
    return { title: maskDigits(r.title).slice(0, 60), subject: maskDigits(subject), tags: cleanLabels(list(r.tags), 5), labels: cleanLabels(list(r.labels), 15), source }
  }
  throw new Error('Filing reply had no title')
}

/** One yes/no per candidate document. */
export async function continuesDoc(docTitle: string, lastPageTail: string, newPageHead: string): Promise<{ yes: boolean; source: Source }> {
  const { text, source } = await ask(fill(GROUP_PROMPT, { title: docTitle, tail: lastPageTail, head: newPageHead }))
  return { yes: /^\W*yes/i.test(text), source }
}

const STOP = /^(the|and|from|last|week|over|with|for|that|this|all|any|my|of|in|on)$/
const stem = (w: string) => (w.length > 3 && !w.endsWith('ss') ? w.replace(/s$/, '') : w)
const MATH = ['math', 'calculus', 'algebra', 'geometry', 'statistics']
/** Abbreviations a query may use; a two-letter query word counts only when it is a key here. */
export const SYNONYMS: Record<string, string[]> = {
  hw: ['homework'], chem: ['chemistry'], bio: ['biology'], calc: ['calculus'], math: MATH, maths: MATH,
  lit: ['literature'], sci: ['science'], eng: ['english'], phys: ['physics'], hist: ['history'], econ: ['economics'], psych: ['psychology'],
}
const queryWords = (query: string) =>
  (query.toLowerCase().match(/[a-z0-9]{2,}/g) ?? []).filter((w) => (w.length > 2 || Object.hasOwn(SYNONYMS, w)) && !STOP.test(w)).map(stem)

/** A word matches by prefix; an abbreviation in SYNONYMS matches only whole, or by a prefix of its expansions ("calc" finds calculus, not calculator). */
const matcher = (q: string) =>
  Object.hasOwn(SYNONYMS, q) ? (w: string) => w === q || SYNONYMS[q].some((a) => w.startsWith(a)) : (w: string) => w.startsWith(q)

/** One point per query word that matches a word of the title, type, tags, labels, type words or text. */
export function keywordScores(docs: Doc[], texts: Record<string, string>, query: string): { doc: Doc; score: number }[] {
  const wanted = queryWords(query).map(matcher)
  return docs.map((doc) => {
    // Type words come from the type itself, so the 150-label cap can never cut them.
    const hay = [doc.title, doc.subject, ...doc.tags, ...(doc.fileLabels ?? []), ...(doc.labels ?? []), ...TYPE_WORDS[cardShape(doc)], texts[doc.id] ?? '']
    const words = hay.join(' ').toLowerCase().match(/[a-z0-9]+/g) ?? []
    return { doc, score: wanted.filter((m) => words.some(m)).length }
  })
}

const ranked = (xs: { doc: Doc; score: number }[]) => xs.sort((a, b) => b.score - a.score || b.doc.updatedAt.getTime() - a.doc.updatedAt.getTime())

/** Keyword narrowing for search: best matches first, then newest. */
export function keywordCandidates(docs: Doc[], texts: Record<string, string>, query: string, max = 12): Doc[] {
  return ranked(keywordScores(docs, texts, query)).slice(0, max).map((x) => x.doc)
}

const need = (query: string) => Math.max(1, Math.ceil(queryWords(query).length / 2))

/** Documents matching at least half the query words: these always show, whatever Nano says. */
export function strongMatches(docs: Doc[], texts: Record<string, string>, query: string): Doc[] {
  return ranked(keywordScores(docs, texts, query).filter((x) => x.score >= need(query))).map((x) => x.doc)
}

/** The in-range numbers from the first line that has any; empty when no line has one. */
export function parseSearchReply(text: string, n: number): number[] {
  for (const line of text.split('\n')) {
    const nums = (line.match(/\d+/g) ?? []).map(Number).filter((k) => k >= 1 && k <= n)
    if (nums.length) return [...new Set(nums)]
  }
  return []
}

/** Nano picks and orders matches; unknown numbers are dropped. */
export async function searchDocs(
  query: string,
  today: string,
  candidates: { id: string; summary: string }[],
  opts?: { deviceMs?: number; cloudMs?: number },
): Promise<{ ids: string[]; source: Source }> {
  const docs = candidates.map((c, i) => `${i + 1}. ${c.summary}`).join('\n')
  const { text, source } = await ask(fill(SEARCH_PROMPT, { today, query, docs }), opts)
  return { ids: parseSearchReply(text, candidates.length).map((k) => candidates[k - 1].id), source }
}

/** Nano re-ranks the keyword candidates; strong keyword matches always follow, and stand alone when Nano finds nothing, fails or hangs (within 4 s when there are any). */
export async function findDocs(
  query: string,
  today: string,
  docs: Doc[],
  texts: Record<string, string>,
  summary: (d: Doc) => string,
): Promise<{ ids: string[]; source: Source | 'keywords' }> {
  const scores = ranked(keywordScores(docs, texts, query))
  const strong = scores.filter((x) => x.score >= need(query)).map((x) => x.doc.id)
  const candidates = scores.slice(0, 12).map(({ doc }) => ({ id: doc.id, summary: summary(doc) }))
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    // ponytail: belt-and-braces race in case the SDK request timeout never fires; 20 s = device 10 s + cloud 10 s, cut to 4 s when keyword matches can stand in.
    const r = await Promise.race([
      searchDocs(query, today, candidates, { deviceMs: 10000, cloudMs: 10000 }),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Search timed out')), strong.length ? 4000 : 20000) }),
    ])
    if (r.ids.length || !strong.length) return { ids: [...new Set([...r.ids, ...strong])], source: r.source }
  } catch (e) {
    if (!strong.length) throw e
  } finally {
    clearTimeout(timer)
  }
  return { ids: strong, source: 'keywords' }
}
