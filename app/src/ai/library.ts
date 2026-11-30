import { InferenceMode } from 'firebase/ai'
import { getSetting } from '@/firebase'
import { cleanLabels, maskDigits, TYPE_NAME } from '@/lib/doctype'
import type { Doc, DocType, Line } from '@/lib/types'
import { fill, GROUP_PROMPT, SEARCH_PROMPT, TITLE_TAIL } from './prompts'
import { run, type Source } from './run'

const ask = (prompt: string) => run(InferenceMode.PREFER_ON_DEVICE, prompt)

const KEY = /^(title|type|category|kind|tags|labels|keywords)(?:\s*:|\s+[-–—](?=\s|$))\s*(.*)$/i
const ALIAS: Record<string, string> = { category: 'type', kind: 'type', keywords: 'labels' }

/** Reads Title/Type/Tags/Labels from a messy reply: code fences, bullets, numbering, ** and # are ignored, a value may sit on the next line, " / " splits lines. Without a Title line: first line = title, second = type, third = tags. Exported for tests. */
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
  return {
    title: (got.title ?? unlabelled[0] ?? '').replace(/^["*\s]+|["*\s]+$/g, '').slice(0, 60),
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
    return { title: maskDigits(r.title), subject: maskDigits(subject), tags: cleanLabels(list(r.tags), 5), labels: cleanLabels(list(r.labels), 15), source }
  }
  throw new Error('Filing reply had no title')
}

/** One yes/no per candidate document. */
export async function continuesDoc(docTitle: string, lastPageTail: string, newPageHead: string): Promise<{ yes: boolean; source: Source }> {
  const { text, source } = await ask(fill(GROUP_PROMPT, { title: docTitle, tail: lastPageTail, head: newPageHead }))
  return { yes: /^\W*yes/i.test(text), source }
}

const STOP = /^(the|and|from|last|week|over|with|for|that|this|all|any|my|of|in|on)$/
const stem = (w: string) => w.replace(/s$/, '')

/** Keyword narrowing for search: matches over title, type, tags and text rank first, then newest. */
export function keywordCandidates(docs: Doc[], texts: Record<string, string>, query: string, max = 12): Doc[] {
  const words = query.toLowerCase().match(/[a-z0-9]{3,}/g)?.filter((w) => !STOP.test(w)).map(stem) ?? []
  const score = (d: Doc) => {
    const hay = `${d.title} ${d.subject} ${d.tags.join(' ')} ${(d.labels ?? []).join(' ')} ${texts[d.id] ?? ''}`.toLowerCase()
    return words.filter((w) => hay.includes(w)).length
  }
  return docs
    .map((d) => ({ d, s: score(d) }))
    .sort((a, b) => b.s - a.s || b.d.updatedAt.getTime() - a.d.updatedAt.getTime())
    .slice(0, max)
    .map((x) => x.d)
}

/** Nano picks and orders matches; unknown numbers are dropped. */
export async function searchDocs(query: string, today: string, candidates: { id: string; summary: string }[]): Promise<{ ids: string[]; source: Source }> {
  const docs = candidates.map((c, i) => `${i + 1}. ${c.summary}`).join('\n')
  const { text, source } = await ask(fill(SEARCH_PROMPT, { today, query, docs }))
  const first = text.split('\n').find((l) => l.trim()) ?? ''
  if (/\bnone\b/i.test(first)) return { ids: [], source }
  const nums = first.split(/[\s,]+/).map((t) => t.replace(/^[([]+|[.,;:)\]]+$/g, '')).filter((t) => /^\d+$/.test(t)).map(Number)
  const ids = nums.filter((n) => n >= 1 && n <= candidates.length).map((n) => candidates[n - 1].id)
  return { ids: [...new Set(ids)], source }
}
