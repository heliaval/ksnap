import { describe, expect, it, vi } from 'vitest'
import { ReadParseError } from '@/lib/lines'
import type { Doc, Line, Page } from '@/lib/types'
import { acceptPlan, derivedMeta, needsMeta, typedFieldsWanted, nextIndex, fileIfReady, paperOf, pendingWork, pendingDelayMs, pickGroup, processPage, searchTextOf, titlePatch } from './process'

const line = (text: string, render: Line['render'] = 'ok'): Line => ({ label: 'Q1', kind: 'printed', text, render, fix: null, edited: false })
const read = (lines: Line[]) => vi.fn(async () => ({ lines, ms: 12, model: 'm' })) as never

describe('processPage saveThumb', () => {
  const meta = { lines: [line('a')], ms: 1, model: 'm', docType: 'receipt', box: [0, 0, 500, 500], quad: null }
  it('is called once after a successful read with the read traits', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    const saveThumb = vi.fn(async () => {})
    await processPage({ read: vi.fn(async () => meta) as never, repair: async () => null, savePage, saveThumb }, 'jpeg')
    expect(saveThumb).toHaveBeenCalledTimes(1)
    expect(saveThumb).toHaveBeenCalledWith('jpeg', { docType: 'receipt', box: [0, 0, 500, 500], quad: null })
    expect(savePage.mock.invocationCallOrder[0]).toBeLessThan(saveThumb.mock.invocationCallOrder[0])
  })
  it('is not called when the read fails', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    const saveThumb = vi.fn(async () => {})
    await processPage({ read: vi.fn(async () => { throw new Error('no') }) as never, repair: async () => null, savePage, saveThumb }, 'jpeg')
    expect(saveThumb).not.toHaveBeenCalled()
  })
  it('a rejecting saveThumb leaves the page saved as done', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    await processPage({ read: vi.fn(async () => meta) as never, repair: async () => null, savePage, saveThumb: async () => { throw new Error('x') } }, 'jpeg')
    expect(savePage).toHaveBeenCalledTimes(1)
    expect(savePage.mock.calls[0][0]).toMatchObject({ status: 'done' })
  })
})

describe('processPage', () => {
  it('repairs failed lines and saves done', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    const repair = vi.fn(async () => ({ text: '$x$', source: 'device' as const }))
    await processPage({ read: read([line('$x', 'failed'), line('ok')]), repair, savePage }, 'jpeg')
    expect(repair).toHaveBeenCalledTimes(1)
    expect(savePage).toHaveBeenCalledWith({
      status: 'done',
      lines: [{ ...line('$x$'), fix: 'device' }, line('ok')],
      model: 'm',
      readMs: 12,
      fieldsFor: ['other'],
    })
  })

  it('saves docType and box with done, and omits them when the read has none', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    const withMeta = vi.fn(async () => ({ lines: [line('a')], ms: 1, model: 'm', docType: 'gift_card', box: [0, 0, 500, 500] })) as never
    await processPage({ read: withMeta, repair: async () => null, savePage }, 'jpeg')
    expect(savePage).toHaveBeenCalledWith(expect.objectContaining({ status: 'done', docType: 'gift_card', box: [0, 0, 500, 500] }))
    const none = vi.fn(async () => ({ lines: [line('a')], ms: 1, model: 'm', docType: null, box: null })) as never
    await processPage({ read: none, repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[1][0]).not.toHaveProperty('docType')
    expect(savePage.mock.calls[1][0]).not.toHaveProperty('box')
  })

  it('saves quad when valid and omits the key when null', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    const q = [100, 100, 900, 120, 880, 900, 120, 880]
    const withQuad = vi.fn(async () => ({ lines: [line('a')], ms: 1, model: 'm', docType: null, box: null, quad: q })) as never
    await processPage({ read: withQuad, repair: async () => null, savePage }, 'jpeg')
    expect(savePage).toHaveBeenCalledWith(expect.objectContaining({ status: 'done', quad: q }))
    const none = vi.fn(async () => ({ lines: [line('a')], ms: 1, model: 'm', docType: null, box: null, quad: null })) as never
    await processPage({ read: none, repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[1][0]).not.toHaveProperty('quad')
  })

  it('saves paperColor and ruling only when non-null', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    const r = vi.fn(async () => ({ lines: [line('a')], ms: 1, model: 'm', docType: null, box: null, quad: null, paperColor: 'yellow', ruling: null })) as never
    await processPage({ read: r, repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[0][0]).toMatchObject({ paperColor: 'yellow' })
    expect(savePage.mock.calls[0][0]).not.toHaveProperty('ruling')
    const none = vi.fn(async () => ({ lines: [line('a')], ms: 1, model: 'm', docType: null, box: null, quad: null, paperColor: null, ruling: null })) as never
    await processPage({ read: none, repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[1][0]).not.toHaveProperty('paperColor')
    expect(savePage.mock.calls[1][0]).not.toHaveProperty('ruling')
  })

  it('saves labels and fields only when non-empty', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    const r = vi.fn(async () => ({ lines: [line('a')], ms: 1, model: 'm', docType: null, box: null, quad: null, labels: ['ticket'], fields: { Event: 'Forest' } })) as never
    await processPage({ read: r, repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[0][0]).toMatchObject({ labels: ['ticket'], fields: { Event: 'Forest' } })
    const none = vi.fn(async () => ({ lines: [line('a')], ms: 1, model: 'm', docType: null, box: null, quad: null, labels: [], fields: {} })) as never
    await processPage({ read: none, repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[1][0]).not.toHaveProperty('labels')
    expect(savePage.mock.calls[1][0]).not.toHaveProperty('fields')
  })

  it('keeps the line failed when repair returns null', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    await processPage({ read: read([line('$x', 'failed')]), repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[0][0].lines?.[0].render).toBe('failed')
  })

  it.each([new ReadParseError('bad json'), new TypeError('x is not iterable')])('saves an error when read throws %s', async (err) => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    await processPage({ read: vi.fn(async () => { throw err }) as never, repair: async () => null, savePage }, 'jpeg')
    expect(savePage).toHaveBeenCalledWith({ status: 'error', error: err.message })
  })

  it('errors on more lines than the rules allow', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    await processPage({ read: read(Array.from({ length: 401 }, () => line('a'))), repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[0][0].status).toBe('error')
  })
})

const doc = (over: Partial<Doc> = {}): Doc => ({ id: 'd', title: '', subject: '', titleUserSet: false, titleSource: null, pageCount: 1, tags: [], updatedAt: new Date(), ...over })
const page = (status: Page['status'], over: Partial<Page> = {}): Page => ({ id: 'p', index: 0, status, error: null, lines: [line('hi')], model: null, readMs: null, groupSuggestion: null, ...over })

describe('titlePatch', () => {
  const next = { title: 'T', subject: 'S', tags: ['a'] }
  it('ignores automatic sources once the user set the title', () => {
    expect(titlePatch(doc({ titleUserSet: true }), next, 'cloud')).toBeNull()
  })
  it('user source sets titleUserSet', () => {
    expect(titlePatch(doc({ titleUserSet: true }), next, 'user')).toEqual({ ...next, titleSource: 'user', titleUserSet: true })
  })
  it('writes fields', () => {
    const withFields = { ...next, fields: { Store: 'X' } }
    expect(titlePatch(doc({ fieldsUserSet: false }), withFields, 'device')).toEqual({ ...withFields, titleSource: 'device' })
    expect(titlePatch(doc(), withFields, 'cloud')).toEqual({ ...withFields, titleSource: 'cloud' })
  })
  it('titlePatch keeps the current user-key values', () => {
    expect(titlePatch(doc({ fieldsUserKeys: ['Event'], fields: { Event: 'Mine' } }), { title: 't', subject: 's', fields: { Event: 'Read', Seat: '1' } }, 'device')!.fields).toEqual({ Event: 'Mine', Seat: '1' })
  })
  it('titlePatch drops a user key the doc no longer has a value for', () => {
    expect(titlePatch(doc({ fieldsUserKeys: ['Event'], fields: {} }), { title: 't', subject: 's', fields: { Event: 'Read', Seat: '1' } }, 'device')!.fields).toEqual({ Seat: '1' })
  })
  it('automatic source patches without titleUserSet', () => {
    expect(titlePatch(doc(), next, 'device')).toEqual({ ...next, titleSource: 'device' })
  })
})

describe('fileIfReady', () => {
  it('stores the type name as the subject for a sticky note', async () => {
    const save = vi.fn(async (_n: unknown, _s: unknown) => {})
    const nano = vi.fn(async () => ({ title: 'Integral equation solution', subject: 'Lecture notes', tags: [], labels: [] as string[], source: 'device' as const }))
    await fileIfReady({ doc: doc(), pages: [{ ...page('done'), docType: 'sticky_note' as const }], fileDoc: nano, save })
    expect(save.mock.calls[0][0]).toMatchObject({ subject: 'Sticky note', docType: 'sticky_note' })
  })
  const fileDoc = vi.fn(async (_lines: Line[]) => ({ title: 'T', subject: 'S', tags: ['a'], labels: [] as string[], source: 'cloud' as const }))
  it('files once every page is done', async () => {
    const save = vi.fn(async () => {})
    await fileIfReady({ doc: doc(), pages: [page('done'), page('done')], fileDoc, save })
    expect(fileDoc).toHaveBeenCalledWith([line('hi'), line('hi')], { docType: null, labels: [] })
    // The caller saves through the setTitle transaction, which re-checks titleUserSet on fresh data.
    expect(save).toHaveBeenCalledWith({ title: 'T', subject: 'S', tags: ['a'], fileLabels: [], searchText: 'hi hi', docType: 'other', labels: ['a'], fields: {} }, 'cloud')
  })
  it('fileIfReady passes page 1 docType and labels as the hint and saves fileLabels', async () => {
    const save = vi.fn(async (_n: unknown, _s: unknown) => {})
    const withLabels = vi.fn(async (_l: Line[], _h?: unknown) => ({ title: 'T', subject: 'S', tags: ['a'], labels: ['chem', 'science'], source: 'device' as const }))
    const pages = [{ ...page('done'), index: 1, docType: 'receipt' as const, labels: ['late'] }, { ...page('done'), index: 0, docType: 'homework' as const, labels: ['chemistry'] }]
    await fileIfReady({ doc: doc(), pages, fileDoc: withLabels, save })
    expect(withLabels).toHaveBeenCalledWith(expect.any(Array), { docType: 'homework', labels: ['chemistry'] })
    const saved = save.mock.calls[0][0] as { fileLabels: string[]; labels: string[] }
    expect(saved.fileLabels).toEqual(['chem', 'science'])
    expect(saved.labels).toEqual(derivedMeta({ ...doc(), tags: ['a'], subject: 'S', fileLabels: ['chem', 'science'] }, pages).labels)
    expect(saved.labels).toContain('chem')
  })
  it('saves docType, labels and fields equal to derivedMeta of the doc with the new tags', async () => {
    const save = vi.fn(async (_n: unknown, _s: unknown) => {})
    const d = doc({ fields: { Store: 'Old' } })
    const pages = [{ ...page('done'), docType: 'receipt' as const, labels: ['groceries'], fields: { Total: '$3.49' } }]
    await fileIfReady({ doc: d, pages, fileDoc, save })
    const m = derivedMeta({ ...d, tags: ['a'], subject: 'S' }, pages)
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ docType: m.docType, labels: m.labels, fields: m.fields }), 'cloud')
    expect(m.fields).toEqual({ Total: '$3.49' }) // page 1's fields replace the stale doc-level Store
  })
  it('always saves fields, keeping the user values', async () => {
    const save = vi.fn(async (_n: unknown, _s: unknown) => {})
    await fileIfReady({ doc: doc({ fieldsUserSet: true, fields: { Event: 'Mine' } }), pages: [page('done')], fileDoc, save })
    expect(save.mock.calls[0][0]).toHaveProperty('fields')
  })
  it('keeps the existing title when filing throws', async () => {
    const save = vi.fn(async () => {})
    const failing = vi.fn(async () => { throw new Error('Filing reply had no title') })
    await expect(fileIfReady({ doc: doc(), pages: [page('done')], fileDoc: failing, save })).resolves.toBeUndefined()
    expect(save).not.toHaveBeenCalled()
  })
  it('waits while a page is still reading, and skips user-titled docs', async () => {
    const save = vi.fn(async () => {})
    fileDoc.mockClear()
    await fileIfReady({ doc: doc(), pages: [page('done'), page('reading')], fileDoc, save })
    await fileIfReady({ doc: doc({ titleUserSet: true }), pages: [page('done')], fileDoc, save })
    expect(fileDoc).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })
})

describe('derivedMeta', () => {
  const ticket = { ...page('done'), docType: 'ticket_or_pass' as const, labels: ['magical forest'], fields: { Event: '2026 Magical Forest', Date: 'Nov 27 - 29' } }
  it('merges tags, page labels and type words, and the type fields', () => {
    expect(derivedMeta(doc({ tags: ['volunteer'], fields: { Subject: 'Math' } }), [ticket])).toEqual({
      docType: 'ticket_or_pass',
      labels: ['volunteer', 'magical forest', 'ticket', 'pass', 'admission', 'entry', 'event'],
      fields: { Event: '2026 Magical Forest', Date: 'Nov 27 - 29' },
    })
  })
  it('takes page 1 fields over stale doc fields, and doc fields only when page 1 has none', () => {
    expect(derivedMeta(doc({ fields: { Event: 'Old', Date: 'old' } }), [{ ...ticket, fields: { Event: 'New' } }]).fields).toEqual({ Event: 'New' })
    expect(derivedMeta(doc({ fields: { Event: 'Old' } }), [{ ...ticket, fields: undefined }]).fields).toEqual({ Event: 'Old' })
  })
  const tk = page('done', { index: 0, docType: 'ticket_or_pass', fields: { Event: 'Zoo', Date: 'May 3', Seat: '12' } })
  it('derivedMeta keeps user keys, fills the rest', () => {
    expect(derivedMeta(doc({ fieldsUserKeys: ['Event', 'Seat'], fields: { Event: 'Mine' } }), [tk]).fields).toEqual({ Event: 'Mine', Date: 'May 3' })
  })
  it("derivedMeta: legacy fieldsUserSet owns every key of the type, so cleared fields stay cleared", () => {
    expect(derivedMeta(doc({ fieldsUserSet: true, fields: { Event: 'Mine' } }), [tk]).fields).toEqual({ Event: 'Mine' })
    const rc = page('done', { index: 0, docType: 'receipt', fields: { Store: 'Costco', Date: 'May 3', Total: '$9' } })
    expect(derivedMeta(doc({ fieldsUserSet: true, fields: {} }), [rc]).fields).toEqual({})
    const unread = [{ ...rc, labels: ['x'], fields: undefined, fieldsFor: ['other' as const] }]
    expect(typedFieldsWanted(doc({}), unread)).toBe('receipt')
    expect(typedFieldsWanted(doc({ fieldsUserSet: true, fields: {} }), unread)).toBeNull()
    expect(derivedMeta(doc({ fields: {} }), [rc]).fields).toEqual({ Store: 'Costco', Date: 'May 3', Total: '$9' })
  })
  it('derivedMeta: empty page fields fall back to doc fields', () => {
    expect(derivedMeta(doc({ docTypeUser: 'receipt', fields: { Store: 'Target' } }), [page('done', { index: 0, fields: {} })]).fields).toEqual({ Store: 'Target' })
  })
  it('derivedMeta keeps user values of other types', () => {
    expect(derivedMeta(doc({ docTypeUser: 'receipt', fieldsUserKeys: ['Subject'], fields: { Subject: 'Math' } }), [page('done', { index: 0, fields: { Store: 'Target' } })]).fields).toEqual({ Store: 'Target', Subject: 'Math' })
  })
  it('ignores docTypeUser for docType', () => {
    const r = derivedMeta(doc({ docTypeUser: 'homework', fields: { Subject: 'Math', Store: 'X' } }), [{ ...page('done'), docType: 'receipt' as const }])
    expect(r.docType).toBe('receipt')
    expect(r.fields).toEqual({ Subject: 'Math' })
    expect(r.labels).toEqual(['homework', 'worksheet', 'assignment', 'school'])
  })
  it('takes page labels in index order', () => {
    const a = { ...page('done'), id: 'a', index: 1, labels: ['b0'] }
    const b = { ...page('done'), id: 'b', index: 0, labels: ['a0'] }
    expect(derivedMeta(doc(), [a, b]).labels.slice(0, 2)).toEqual(['a0', 'b0'])
  })
  it('derivedMeta merges fileLabels and caps at 150', () => {
    const pages = [0, 1, 2].map((n) => ({ ...page('done'), id: 'p' + n, index: n, labels: Array.from({ length: 50 }, (_, i) => `p${n}-${i}`) }))
    const r = derivedMeta(doc({ tags: ['tag'], fileLabels: ['chem', 'forces'] }), pages)
    expect(r.labels).toHaveLength(150)
    expect(r.labels).toEqual(expect.arrayContaining(['tag', 'chem', 'forces']))
  })
  it('derivedMeta masks digits in fileLabels', () => {
    expect(derivedMeta(doc({ fileLabels: ['card 4111111111111111', 'gift'] }), []).labels).toEqual(expect.arrayContaining(['gift']))
    expect(derivedMeta(doc({ fileLabels: ['card 4111111111111111'] }), []).labels.join(' ')).not.toMatch(/card|4111/)
  })
})

describe('paperOf', () => {
  const pg = (index: number, over: Partial<Page> = {}): Page => ({ ...page('done'), index, ...over })
  it('takes the lowest-index done page in any array order', () => {
    const a = pg(0, { paperColor: 'cream', ruling: 'lined' })
    const b = pg(1, { paperColor: 'pink' })
    expect(paperOf([b, a])).toEqual({ color: 'cream', ruling: 'lined' })
    expect(paperOf([a, b])).toEqual({ color: 'cream', ruling: 'lined' })
  })
  it('skips pages still reading and drops null fields', () => {
    expect(paperOf([pg(0, { status: 'reading', paperColor: 'pink' }), pg(1, { paperColor: 'blue', ruling: null })])).toEqual({ color: 'blue' })
  })
  it('is undefined without traits', () => {
    expect(paperOf([pg(0, { paperColor: null, ruling: null }), pg(1)])).toBeUndefined()
    expect(paperOf([])).toBeUndefined()
  })
})

describe('fileIfReady paper', () => {
  const fileDoc = vi.fn(async (_l: Line[]) => ({ title: 'T', subject: 'S', tags: [], labels: [] as string[], source: 'cloud' as const }))
  it('adds paper to the save only when present', async () => {
    const save = vi.fn(async (_n: unknown, _s: unknown) => {})
    await fileIfReady({ doc: doc(), pages: [{ ...page('done'), paperColor: 'kraft' }], fileDoc, save })
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ paper: { color: 'kraft' } }), 'cloud')
    await fileIfReady({ doc: doc(), pages: [page('done')], fileDoc, save })
    expect(save.mock.calls[1][0]).not.toHaveProperty('paper')
  })
})

describe('fileIfReady docType', () => {
  const fileDoc = vi.fn(async (_l: Line[]) => ({ title: 'T', subject: 'S', tags: [], labels: [] as string[], source: 'cloud' as const }))
  it("saves page 1's detected docType, else other", async () => {
    const save = vi.fn(async (_n: unknown, _s: unknown) => {})
    await fileIfReady({ doc: doc(), pages: [{ ...page('done'), docType: 'ticket_or_pass' }], fileDoc, save })
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ docType: 'ticket_or_pass' }), 'cloud')
    await fileIfReady({ doc: doc({ docTypeUser: 'receipt' }), pages: [page('done')], fileDoc, save })
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ docType: 'other' }), 'cloud')
  })
})

describe('pickGroup', () => {
  const c = [{ docId: 'a', title: 'A', tail: 'ta' }, { docId: 'b', title: 'B', tail: 'tb' }, { docId: 'c', title: 'C', tail: 'tc' }]
  it('returns the first yes and stops asking', async () => {
    const ask = vi.fn(async (title: string) => ({ yes: title === 'B' || title === 'C', source: 'device' as const }))
    expect(await pickGroup(c, 'head', ask)).toEqual({ docId: 'b', title: 'B', source: 'device' })
    expect(ask).toHaveBeenCalledTimes(2)
    expect(ask).toHaveBeenCalledWith('B', 'tb', 'head')
  })
  it('returns null when none continue', async () => {
    expect(await pickGroup(c, 'h', async () => ({ yes: false, source: 'cloud' }))).toBeNull()
  })
})

describe('nextIndex', () => {
  it('is 0 with no pages and highest + 1 otherwise', () => {
    expect(nextIndex(null)).toBe(0)
    expect(nextIndex(0)).toBe(1)
    expect(nextIndex(4)).toBe(5)
  })
})

describe('acceptPlan', () => {
  const seen = { maxIndex: 4 as number | null, count: 3 }
  it('moves after the highest index and deletes a single-page source', () => {
    expect(acceptPlan({ pageCount: 1 }, { pageCount: 3 }, seen)).toEqual({ action: 'move', index: 5, deleteSource: true, srcCount: 0 })
  })
  it('keeps a source that gained pages and decrements its count', () => {
    expect(acceptPlan({ pageCount: 2 }, { pageCount: 3 }, seen)).toMatchObject({ action: 'move', deleteSource: false, srcCount: 1 })
  })
  it('clears the suggestion when the target is gone', () => {
    expect(acceptPlan({ pageCount: 1 }, null, seen)).toEqual({ action: 'clear' })
  })
  it('is stale when the target page count changed since the index query', () => {
    expect(acceptPlan({ pageCount: 1 }, { pageCount: 4 }, seen)).toEqual({ action: 'stale' })
  })
})

describe('searchTextOf', () => {
  it('never keeps a card number or PIN', () => {
    const t = searchTextOf([{ lines: [line('Card 6006 4912 3456 7890'), line('PIN 4821')] } as Page])
    expect(t).not.toContain('6006')
    expect(t).not.toContain('4821')
    expect(t).toContain('7890')
  })
  it('joins every line text with spaces and caps at 600 characters', () => {
    const p = { ...page('done'), lines: [line('Total'), line('$42.10')] }
    expect(searchTextOf([p])).toBe('Total $42.10')
    expect(searchTextOf([{ ...p, lines: [line('x'.repeat(900))] }]).length).toBe(600)
  })
})

describe('pendingWork', () => {
  const done = (over: Partial<Page> = {}) => ({ ...page('done'), ...over })
  it('files when all pages are done and no title was set', () => {
    expect(pendingWork(doc({ titleSource: null }), [done(), done()])).toEqual({ file: true, group: false })
  })
  it('does not file once titled, user-titled, or while a page is reading', () => {
    expect(pendingWork(doc({ titleSource: 'cloud' }), [done()]).file).toBe(false)
    expect(pendingWork(doc({ titleSource: null, titleUserSet: true }), [done()]).file).toBe(false)
    expect(pendingWork(doc({ titleSource: null }), [done(), page('reading')]).file).toBe(false)
    expect(pendingWork(doc({ titleSource: null }), []).file).toBe(false)
  })
  it('groups one done, unchecked page without a suggestion', () => {
    expect(pendingWork(doc({ titleSource: 'cloud' }), [done()]).group).toBe(true)
    expect(pendingWork(doc(), [done({ groupChecked: true })]).group).toBe(false)
    expect(pendingWork(doc(), [done({ groupSuggestion: { docId: 'x', title: 'X', pageNumber: 2, source: 'cloud' } })]).group).toBe(false)
    expect(pendingWork(doc(), [done(), done()]).group).toBe(false)
    expect(pendingWork(doc(), [page('reading')]).group).toBe(false)
  })
})

describe('pendingDelayMs', () => {
  it('is immediate when on-device AI is on', () => expect(pendingDelayMs('on', false)).toBe(0))
  it('gives a laptop with Nano 30 s before the cloud files it', () => expect(pendingDelayMs('unavailable', true)).toBe(30_000))
  it('is null while unresolved, downloadable or downloading', () => {
    expect(pendingDelayMs('unavailable', false)).toBeNull()
    expect(pendingDelayMs('ready', true)).toBeNull()
    expect(pendingDelayMs('downloading', true)).toBeNull()
  })
})

describe('needsMeta', () => {
  const pg = (over: Partial<Page>): Page => ({ id: 'p', index: 0, status: 'done', error: null, lines: [], model: null, readMs: null, groupSuggestion: null, ...over })
  it('is true for a done first page without labels', () => {
    expect(needsMeta([pg({ index: 1, labels: ['x'] }), pg({ index: 0 })])).toBe(true)
  })
  it('is false once labels exist, even empty', () => {
    expect(needsMeta([pg({ labels: [] })])).toBe(false)
  })
  it('is false while the first page is reading, and for no pages', () => {
    expect(needsMeta([pg({ status: 'reading' })])).toBe(false)
    expect(needsMeta([])).toBe(false)
  })
})

describe('typedFieldsWanted', () => {
  const p1 = (o: Partial<Page> = {}) => page('done', { index: 0, docType: 'homework', labels: ['x'], fields: { Subject: 'Math' }, ...o })
  it('Show as ticket on a homework read', () => {
    expect(typedFieldsWanted(doc({ docTypeUser: 'ticket_or_pass' }), [p1()])).toBe('ticket_or_pass')
  })
  it('null when the type was already read', () => {
    expect(typedFieldsWanted(doc({ docTypeUser: 'ticket_or_pass' }), [p1({ fieldsFor: ['homework', 'ticket_or_pass'] })])).toBeNull()
    expect(typedFieldsWanted(doc({}), [p1()])).toBeNull() // automatic homework, read as homework
  })
  it('null when a key has a value, the type has no keys, a backfill is pending, or page 1 is not done', () => {
    expect(typedFieldsWanted(doc({ docTypeUser: 'ticket_or_pass', fields: { Event: 'Zoo' } }), [p1()])).toBeNull()
    expect(typedFieldsWanted(doc({ docTypeUser: 'sticky_note' }), [p1()])).toBeNull()
    expect(typedFieldsWanted(doc({ docTypeUser: 'receipt' }), [p1({ labels: undefined })])).toBeNull()
    expect(typedFieldsWanted(doc({ docTypeUser: 'receipt' }), [p1({ status: 'reading' })])).toBeNull()
  })
  it('null when the user set every key of the type', () => {
    expect(typedFieldsWanted(doc({ docTypeUser: 'receipt', fieldsUserKeys: ['Store', 'Date', 'Total'] }), [p1()])).toBeNull()
  })
  it('processPage records which type the fields were read for', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    const r = (docType: string | null) => vi.fn(async () => ({ lines: [line('a')], ms: 1, model: 'm', docType, box: null, quad: null })) as never
    await processPage({ read: r('receipt'), repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[0][0]).toMatchObject({ fieldsFor: ['receipt'] })
    await processPage({ read: r(null), repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[1][0]).toMatchObject({ fieldsFor: ['other'] })
  })
})
