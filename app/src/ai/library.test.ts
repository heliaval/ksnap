import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Doc, Line } from '@/lib/types'
import { generateContent, getGenerativeModel, reply } from './mock'

vi.mock('firebase/ai', async (orig) => ({ ...(await orig<typeof import('firebase/ai')>()), getGenerativeModel }))
vi.mock('@/firebase', () => ({ ai: {}, getSetting: (k: string) => `${k} text` }))
import { continuesDoc, fileDoc, keywordCandidates, searchDocs } from './library'

const line = (text: string): Line => ({ label: '', kind: 'printed', text, render: 'ok', fix: null, edited: false })
beforeEach(() => generateContent.mockReset())

describe('fileDoc', () => {
  it('parses labelled lines', async () => {
    reply('Title: Intermolecular forces\nType: Chemistry worksheet\nTags: Chemistry, Forces, #bonds')
    expect(await fileDoc([line('x')])).toEqual({ title: 'Intermolecular forces', subject: 'Chemistry worksheet', tags: ['chemistry', 'forces', 'bonds'], source: 'device' })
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
    expect(sent).toBe('title_prompt text\nhi')
    expect(sent).not.toContain('"unknown"')
    expect(r).not.toHaveProperty('fields')
  })
})

describe('fileDoc empty reply', () => {
  it('throws', async () => {
    reply('')
    await expect(fileDoc([line('x')])).rejects.toThrow()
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
