import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Doc, Line } from '@/lib/types'
import { generateContent, getGenerativeModel, reply } from './mock'

vi.mock('firebase/ai', async (orig) => ({ ...(await orig<typeof import('firebase/ai')>()), getGenerativeModel }))
const { getSetting } = vi.hoisted(() => ({ getSetting: vi.fn((k: string) => `${k} text`) }))
vi.mock('@/firebase', () => ({ ai: {}, getSetting }))
import { continuesDoc, fileDoc, findDocs, keywordCandidates, parseSearchReply, searchDocs, strongMatches } from './library'
import { TITLE_PROMPT } from './prompts'
import { setDeviceTrouble } from './run'

const line = (text: string): Line => ({ label: '', kind: 'printed', text, render: 'ok', fix: null, edited: false })
beforeEach(() => { generateContent.mockReset(); setDeviceTrouble(null) })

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
  it('masks a card number cut by the 60-character limit', async () => {
    reply(`Title: ${'a'.repeat(54)} 6006491234567890\nType: Receipt`)
    const r = await fileDoc([line('x')])
    expect(r.title).toHaveLength(60)
    expect(r.title).not.toMatch(/\d/)
  })
  it('drops a preamble ending with a colon from an unlabelled reply', async () => {
    reply('Sure, here it is:\nMolecular shape\nConcept notes\nforces, shape')
    expect(await fileDoc([line('x')])).toMatchObject({ title: 'Molecular shape', subject: 'Concept notes', tags: ['forces', 'shape'] })
  })
  it('finishes in the cloud when the device call hangs', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('LanguageModel', { availability: async () => 'available' })
    try {
      generateContent.mockReturnValueOnce(new Promise(() => {}))
      reply('Title: Chem quiz', 'in_cloud')
      const p = fileDoc([line('x')])
      await vi.advanceTimersByTimeAsync(20000)
      expect(await p).toMatchObject({ title: 'Chem quiz', source: 'cloud' })
    } finally {
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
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

describe('search that never hides keyword matches', () => {
  const base = { titleUserSet: false, titleSource: null, pageCount: 1 }
  const chem: Doc = { ...base, id: 'chem', title: 'Intermolecular forces practice', subject: 'Chemistry worksheet', tags: ['chemistry', 'homework'], docType: 'homework', updatedAt: new Date(2026, 10, 20) }
  const calc: Doc = { ...base, id: 'calc', title: 'Calculus III Chapter 11 Notes', subject: 'Lecture notes', tags: ['calculus', 'math'], docType: 'other', updatedAt: new Date(2026, 10, 19) }
  const rcpt: Doc = { ...base, id: 'rcpt', title: "Trader Joe's receipt", subject: 'Receipt', tags: [], labels: ['groceries'], docType: 'receipt', updatedAt: new Date(2026, 10, 18) }
  const old: Doc = { ...base, id: 'old', title: 'Polarity worksheet', subject: '', tags: [], docType: 'homework', updatedAt: new Date(2026, 10, 17) }
  const docs = [chem, calc, rcpt, old]
  const texts = { rcpt: 'TOTAL $34.12' }
  const ids = (q: string) => strongMatches(docs, texts, q).map((d) => d.id)
  const summary = (d: Doc) => d.title
  const find = (q = 'chem homework') => findDocs(q, '2026-11-30', docs, texts, summary)

  it('strongMatches: chem homework finds chem, then the old homework by its type words', () => expect(ids('chem homework')).toEqual(['chem', 'old']))
  it('strongMatches: chemistry', () => expect(ids('chemistry')).toEqual(['chem']))
  it('strongMatches: calc notes', () => expect(ids('calc notes')).toEqual(['calc']))
  it('strongMatches: hw expands to homework', () => expect(ids('hw')).toEqual(expect.arrayContaining(['chem', 'old'])))
  it('strongMatches: receipts over $30', () => expect(ids('receipts over $30')).toContain('rcpt'))
  it('strongMatches: matches word starts, not substrings', () => {
    expect(strongMatches([{ ...old, id: 'e', title: 'education', docType: 'other' }], {}, 'cat')).toEqual([])
  })
  it('strongMatches: a short word is not stemmed into a prefix', () => {
    expect(strongMatches([{ ...old, id: 'b', title: 'but notes', docType: 'other' }], {}, 'bus')).toEqual([])
  })
  it('strongMatches: an abbreviation matches only as a whole word or by its expansion', () => {
    const d = (id: string, title: string): Doc => ({ ...old, id, title, docType: 'other' })
    expect(strongMatches([d('e', 'engine manual')], {}, 'eng')).toEqual([])
    expect(strongMatches([d('k', 'calculus quiz'), d('r', 'calculator receipt')], {}, 'calc').map((x) => x.id)).toEqual(['k'])
  })
  it('strongMatches: type words count even when labels were cut', () => {
    expect(strongMatches([{ ...old, labels: Array.from({ length: 150 }, (_, i) => 'w' + i) }], {}, 'homework').map((d) => d.id)).toEqual(['old'])
  })

  it('parseSearchReply reads numbers from any line', () => {
    expect(parseSearchReply('2, 4', 4)).toEqual([2, 4])
    expect(parseSearchReply('Here are the matches:\n2 and 4', 4)).toEqual([2, 4])
    expect(parseSearchReply('Documents 3 and 9', 4)).toEqual([3])
    expect(parseSearchReply('NONE', 4)).toEqual([])
    expect(parseSearchReply('None of these.', 4)).toEqual([])
    expect(parseSearchReply('blah', 4)).toEqual([])
    expect(parseSearchReply('1, 1, 2', 4)).toEqual([1, 2])
  })

  it('searchDocs uses 10 s device and cloud timeouts when asked', async () => {
    reply('1')
    await searchDocs('q', '2026-11-30', [{ id: 'a', summary: 'A' }], { deviceMs: 10000, cloudMs: 10000 })
    expect((getGenerativeModel.mock.calls.at(-1) as unknown[])[2]).toEqual({ timeout: 10000 })
  })

  it('findDocs: Nano order first, then the other strong matches', async () => {
    // candidates rank chem, old first; Nano picks number 2 (old)
    reply('2')
    expect(await find()).toEqual({ ids: ['old', 'chem'], source: 'device' })
    expect((getGenerativeModel.mock.calls.at(-1) as unknown[])[2]).toEqual({ timeout: 10000 })
  })
  it('findDocs: NONE falls back to keyword matches', async () => {
    reply('NONE')
    expect(await find()).toEqual({ ids: ['chem', 'old'], source: 'keywords' })
  })
  it('findDocs: garbage falls back to keyword matches', async () => {
    reply('I am not sure what you mean.')
    expect(await find()).toEqual({ ids: ['chem', 'old'], source: 'keywords' })
  })
  // Device available: two device attempts, then the cloud, all rejecting.
  const failEverywhere = () => {
    vi.stubGlobal('LanguageModel', { availability: async () => 'available' })
    for (let i = 0; i < 3; i++) generateContent.mockRejectedValueOnce(new Error('down'))
  }
  it('findDocs: failing on device and in the cloud falls back to keyword matches', async () => {
    failEverywhere()
    try {
      expect(await find()).toEqual({ ids: ['chem', 'old'], source: 'keywords' })
      expect(generateContent).toHaveBeenCalledTimes(3)
    } finally {
      vi.unstubAllGlobals()
    }
  })
  it('findDocs rethrows when Nano fails and nothing matches by keyword', async () => {
    failEverywhere()
    try {
      await expect(find('zebra')).rejects.toThrow('down')
    } finally {
      vi.unstubAllGlobals()
    }
  })
  it('findDocs shows keyword matches within 4 s on a hang', async () => {
    vi.useFakeTimers()
    try {
      generateContent.mockReturnValueOnce(new Promise(() => {}))
      const p = find()
      await vi.advanceTimersByTimeAsync(4000)
      expect(await p).toEqual({ ids: ['chem', 'old'], source: 'keywords' })
    } finally {
      vi.useRealTimers()
    }
  })
  it('findDocs finishes on a hang with the keyword matches', async () => {
    vi.useFakeTimers()
    try {
      generateContent.mockReturnValueOnce(new Promise(() => {}))
      const p = find()
      await vi.advanceTimersByTimeAsync(20000)
      expect(await p).toEqual({ ids: ['chem', 'old'], source: 'keywords' })
    } finally {
      vi.useRealTimers()
    }
  })
})
