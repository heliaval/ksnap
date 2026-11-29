import { InferenceMode } from 'firebase/ai'
import { getSetting } from '@/firebase'
import { cleanFields, FIELD_KEYS, maskDigits } from '@/lib/doctype'
import type { Doc, DocType, Line } from '@/lib/types'
import { FIELD_PROMPT, fill, GROUP_PROMPT, SEARCH_PROMPT } from './prompts'
import { run, type Source } from './run'

const ask = (prompt: string) => run(InferenceMode.PREFER_ON_DEVICE, prompt)

/** Auto-filing: title, type, tags, and for types with fields (FIELD_KEYS) those fields. Throws on an empty reply so callers keep the existing title. Labelled lines first, else first line = title, second = type, third = tags. */
export async function fileDoc(lines: Line[], docType: DocType = 'other'): Promise<{ title: string; subject: string; tags: string[]; fields: Record<string, string>; source: Source }> {
  const keys = FIELD_KEYS[docType]
  const extra = keys.length ? `\n\n${fill(FIELD_PROMPT, { keys: keys.join(', ') })}` : ''
  const { text, source } = await ask(`${getSetting('title_prompt')}\n${lines.map((l) => l.text).join('\n').slice(0, 3000)}${extra}`)
  const rows = text.split(/\n| \/ /).map((r) => r.trim()).filter(Boolean)
  const labelled = (name: string) => rows.find((r) => new RegExp(`^\\W*${name}\\W*:`, 'i').test(r))?.replace(/^[^:]*:/, '').trim()
  const unlabelled = rows.filter((r) => !/^\W*(title|type|tags)\W*:/i.test(r))
  const title = (labelled('Title') ?? unlabelled[0] ?? '').replace(/^["*\s]+|["*\s]+$/g, '').slice(0, 60)
  const subject = labelled('Type') ?? (labelled('Title') ? '' : unlabelled[1]) ?? ''
  const tags = (labelled('Tags') ?? (labelled('Title') ? '' : unlabelled[2]) ?? '')
    .split(',')
    .map((t) => t.trim().replace(/^#/, '').toLowerCase())
    .filter(Boolean)
    .slice(0, 5)
  if (!title) throw new Error('Filing reply had no title')
  // Only the asked-for keys are read, so an unasked key in the reply never becomes a field.
  const fields = cleanFields(docType, Object.fromEntries(keys.map((k) => [k, labelled(k) ?? ''])))
  // A card number or PIN never lands in the title, subject or tags.
  return { title: maskDigits(title), subject: maskDigits(subject), tags: tags.map(maskDigits), fields, source }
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
    const hay = `${d.title} ${d.subject} ${d.tags.join(' ')} ${texts[d.id] ?? ''}`.toLowerCase()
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
