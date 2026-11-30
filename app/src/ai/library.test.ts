import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Doc, Line } from '@/lib/types'
import { generateContent, getGenerativeModel, reply } from './mock'

vi.mock('firebase/ai', async (orig) => ({ ...(await orig<typeof import('firebase/ai')>()), getGenerativeModel }))
const { getSetting } = vi.hoisted(() => ({ getSetting: vi.fn((k: string) => `${k} text`) }))
vi.mock('@/firebase', () => ({ ai: {}, getSetting }))
import { continuesDoc, fileDoc, keywordCandidates, searchDocs } from './library'
import { TITLE_PROMPT } from './prompts'

const line = (text: string): Line => ({ label: '', kind: 'printed', text, render: 'ok', fix: null, edited: false })
beforeEach(() => generateContent.mockReset())

describe('fileDoc', () => {
  it('parses labelled lines', async () => {
    reply('Title: Intermolecular forces\nType: Chemistry worksheet\nTags: Chemistry, Forces, #bonds')
    expect(await fileDoc([line('x')])).toEqual({ title: 'Intermolecular forces', subject: 'Chemistry worksheet', tags: ['chemistry', 'forces', 'bonds'], labels: [], source: 'device' })
  })
  it('masks a card number in the title, subject and tags', async () => {
    reply('Title: Card 6006 4912 3456 7890\nType: Gift 6006491234567890\nTags: gift, 6006-4912-3456-7890')
    const r = await fileDoc([line('x')])
    expect(JSON.stringify(r)).not.toMatch(/6006|4912|3456/)
    expect(r.title).toContain('7890')
  })
  it('tolerates unlabelled replies', async () => {
    reply('Molecular shape / Concept notes / forces, shape')
    expect(await fileDoc([line('x')])).toMatchObject({ title: 'Molecular shape', subject: 'Concept notes', tags: ['forces', 'shape'] })
    reply('Molecular shape\nConcept notes\nforces, shape')
    expect(await fileDoc([line('x')])).toMatchObject({ title: 'Molecular shape', subject: 'Concept notes', tags: ['forces', 'shape'] })
  })
  it('cuts the title to 60 and tags to 5', async () => {
    reply(`Title: ${'a'.repeat(90)}\nType: Receipt\nTags: a,b,c,d,e,f,g`, 'in_cloud')
    const r = await fileDoc([line('x')])
    expect(r.title).toHaveLength(60)
    expect(r.tags).toHaveLength(5)
    expect(r.source).toBe('cloud')
  })
})

describe('fileDoc prompt', () => {
  it('asks for no fields and returns none', async () => {
    reply('Title: X\nType: Receipt\nTags: a\nStore: Greenway')
    const r = await fileDoc([line('hi')])
    const sent = generateContent.mock.calls.at(-1)![0] as string
    expect(sent.startsWith('title_prompt text\n')).toBe(true)
    expect(sent.endsWith('-----\nhi\n-----')).toBe(true)
    expect(sent).not.toContain('"unknown"')
    expect(r).not.toHaveProperty('fields')
  })
})

describe('fileDoc empty reply', () => {
  it('throws after two empty titles', async () => {
    reply('')
    reply('\n**Type:** Receipt\n')
    await expect(fileDoc([line('x')])).rejects.toThrow()
    expect(generateContent).toHaveBeenCalledTimes(2)
  })
  it('retries once on an empty title', async () => {
    reply('')
    reply('Title: Chem quiz\nType: Quiz')
    expect((await fileDoc([line('x')])).title).toBe('Chem quiz')
    expect(generateContent).toHaveBeenCalledTimes(2)
    expect(generateContent.mock.calls[0][0]).toBe(generateContent.mock.calls[1][0])
  })
})

describe('fileDoc tolerant parser', () => {
  beforeEach(() => getSetting.mockImplementation((k: string) => (k === 'title_prompt' ? TITLE_PROMPT : `${k} text`)))
  it('parses the four-line format with Labels', async () => {
    reply('Title: Intermolecular forces practice\nType: Chemistry worksheet\nTags: chemistry, intermolecular forces, homework\nLabels: chem, hydrogen bonding, dipole, polarity, molecules, science, class assignment, worksheet, school, bonds')
    const r = await fileDoc([line('x')])
    expect(r).toMatchObject({ title: 'Intermolecular forces practice', subject: 'Chemistry worksheet', tags: ['chemistry', 'intermolecular forces', 'homework'] })
    expect(r.labels).toHaveLength(10)
    expect(r.labels).toContain('chem')
  })
  it('strips markdown', async () => {
    reply('```\n**Title:** Intermolecular forces practice\n- **Type:** Chemistry worksheet\n* Tags: chemistry, homework\n1. Labels: chem, science\n```')
    expect(await fileDoc([line('x')])).toMatchObject({ title: 'Intermolecular forces practice', subject: 'Chemistry worksheet', tags: ['chemistry', 'homework'], labels: ['chem', 'science'] })
  })
  it('reads headings, bold keys and "Title -" variants', async () => {
    reply('## Title - Spanish vocab quiz\n\n\n**Type** - Quiz\n> TAGS: spanish, vocab\n')
    expect(await fileDoc([line('x')])).toMatchObject({ title: 'Spanish vocab quiz', subject: 'Quiz', tags: ['spanish', 'vocab'] })
  })
  it('value on the next line', async () => {
    reply('Title:\nCalculus III Chapter 11 Notes\nType:\nLecture notes')
    expect(await fileDoc([line('x')])).toMatchObject({ title: 'Calculus III Chapter 11 Notes', subject: 'Lecture notes' })
  })
  it('Category and Keywords aliases', async () => {
    reply('Title: Lease\nCategory: Rental agreement\nTags: housing\nKeywords: rent, apartment')
    expect(await fileDoc([line('x')])).toMatchObject({ subject: 'Rental agreement', tags: ['housing'], labels: ['rent', 'apartment'] })
    reply('Title: Lease\nKind: Contract')
    expect((await fileDoc([line('x')])).subject).toBe('Contract')
  })
  it('slash-joined single line', async () => {
    reply("Title: Receipt Trader Joe's / Type: Receipt / Tags: groceries, food")
    expect(await fileDoc([line('x')])).toMatchObject({ title: "Receipt Trader Joe's", subject: 'Receipt', tags: ['groceries', 'food'] })
  })
  it('preamble before the lines', async () => {
    reply('Sure! Here is the filing:\n\nTitle: Physics lab report\nType: Lab report\nTags: physics')
    expect(await fileDoc([line('x')])).toMatchObject({ title: 'Physics lab report', subject: 'Lab report' })
  })
  it('subject falls back to the hint type', async () => {
    reply('Title: X')
    expect((await fileDoc([line('x')], { docType: 'receipt' })).subject).toBe('Receipt')
    reply('Title: X')
    expect((await fileDoc([line('x')], { docType: 'homework' })).subject).toBe('Worksheet')
    reply('Title: X')
    expect((await fileDoc([line('x')])).subject).toBe('')
  })
  it('masks a card number in labels', async () => {
    reply('Title: Gift card\nLabels: gift, 6035 1234 5678 9012')
    expect((await fileDoc([line('x')])).labels).toEqual(['gift'])
  })
  it('caps labels at 15 and tags at 5', async () => {
    reply(`Title: X\nTags: ${Array.from({ length: 9 }, (_, i) => 't' + i).join(', ')}\nLabels: ${Array.from({ length: 30 }, (_, i) => 'l' + i).join(', ')}`)
    const r = await fileDoc([line('x')])
    expect(r.tags).toHaveLength(5)
    expect(r.labels).toHaveLength(15)
  })
  it('prompt puts the fenced text last with the hint', async () => {
    reply('Title: X')
    await fileDoc([line('Q1. What is a dipole?')], { docType: 'homework', labels: ['chemistry', 'forces'] })
    const sent = generateContent.mock.calls[0][0] as string
    expect(sent.endsWith('-----\nQ1. What is a dipole?\n-----')).toBe(true)
    expect(sent).toContain('Hint from the page read: type: homework; labels: chemistry, forces')
    expect(sent).not.toMatch(/\{(hint|text)\}/)
  })
  it('hint is none without page data', async () => {
    reply('Title: X')
    await fileDoc([line('x')])
    expect(generateContent.mock.calls[0][0]).toContain('Hint from the page read: none')
  })
  it('old prompt without {text} still gets the text', async () => {
    getSetting.mockImplementation(() => 'File this document.')
    reply('Title: X')
    await fileDoc([line('the document body')], { docType: 'receipt' })
    const sent = generateContent.mock.calls[0][0] as string
    expect(sent.startsWith('File this document.')).toBe(true)
    expect(sent).toContain('the document body')
    expect(sent).toContain('type: receipt')
  })
})

describe('continuesDoc', () => {
  it('maps yes and no', async () => {
    reply('Yes.')
    expect((await continuesDoc('T', 'tail', 'head')).yes).toBe(true)
    reply('no')
    expect((await continuesDoc('T', 'tail', 'head')).yes).toBe(false)
  })
})

describe('searchDocs', () => {
  const cands = [
    { id: 'a', summary: 'Receipt 2026-11-20 total $41' },
    { id: 'b', summary: 'Notes 2026-11-01' },
  ]
  it('maps numbers to ids and drops unknown ones', async () => {
    reply('2, 1, 9')
    expect((await searchDocs('q', '2026-11-26', cands)).ids).toEqual(['b', 'a'])
    expect(generateContent.mock.calls[0][0]).toContain('Today is 2026-11-26')
    expect(generateContent.mock.calls[0][0]).toContain('1. Receipt 2026-11-20 total $41')
  })
  it('reads only the answer line', async () => {
    const three = [...cands, { id: 'c', summary: 'Lease 2026-10-01' }]
    for (const [r, want] of [['3', ['c']], ['3, 1', ['c', 'a']], ['3\nReceipt 2026-11-20', ['c']], ['2026-11-20', []], ['3.', ['c']], ['3, 1.', ['c', 'a']], ['(2)', ['b']], ['Nonetheless 2', ['b']]] as const) {
      reply(r)
      expect((await searchDocs('q', '2026-11-26', three)).ids).toEqual(want)
    }
  })
  it('NONE is empty', async () => {
    reply('NONE')
    expect((await searchDocs('q', '2026-11-26', cands)).ids).toEqual([])
  })
})

describe('keywordCandidates', () => {
  const doc = (id: string, title: string, day: number, tags: string[] = []): Doc => ({ id, title, subject: '', titleUserSet: false, titleSource: null, pageCount: 1, tags, updatedAt: new Date(2026, 10, day) })
  it('ranks matches first, then recency, capped', () => {
    const docs = [doc('a', 'Lease', 1), doc('b', 'Groceries', 2, ['receipt']), doc('c', 'Chem', 3)]
    const r = keywordCandidates(docs, { c: 'the receipts total' }, 'receipts', 2)
    expect(r.map((d) => d.id)).toEqual(['c', 'b'])
  })
  it('matches hidden labels', () => {
    const docs = [{ ...doc('a', 'Forest', 1), labels: ['admission'] }, doc('b', 'Chem', 3)]
    expect(keywordCandidates(docs, {}, 'admission')[0].id).toBe('a')
  })
})
