import { describe, expect, it } from 'vitest'
import { DOC_TYPES, detectedType, effectiveType, keywordType, parseReadMeta, TYPE_LABEL } from './doctype'
import type { Doc, DocType, Page } from './types'

const meta = (o: object) => parseReadMeta(JSON.stringify({ lines: [], ...o }))

describe('parseReadMeta', () => {
  it('keeps a valid type and box', () => {
    expect(meta({ docType: 'receipt', box: [10, 20, 900, 800] })).toEqual({ docType: 'receipt', box: [10, 20, 900, 800] })
  })
  it.each(DOC_TYPES)('accepts %s', (t) => expect(meta({ docType: t }).docType).toBe(t))
  it('drops an unknown, missing or non-string type', () => {
    expect(meta({ docType: 'invoice' }).docType).toBeNull()
    expect(meta({}).docType).toBeNull()
    expect(meta({ docType: 5 }).docType).toBeNull()
  })
  it.each([[[1, 2, 3]], [[1, 2, 'a', 4]], [null], ['x'], [[1, 2, 3, 4, 5]], [[1, 2, 3, null]]])('drops malformed box %j', (b) => {
    expect(meta({ box: b }).box).toBeNull()
  })
  it('drops an inverted or empty box', () => {
    expect(meta({ box: [800, 0, 100, 500] }).box).toBeNull()
    expect(meta({ box: [0, 500, 500, 100] }).box).toBeNull()
    expect(meta({ box: [100, 100, 100, 500] }).box).toBeNull()
  })
  it('clamps out-of-range values to 0..1000 and rounds to integers', () => {
    expect(meta({ box: [-20, 10.4, 1200, 999.6] }).box).toEqual([0, 10, 1000, 1000])
  })
  it('never throws on bad JSON or a non-object', () => {
    for (const j of ['nope', 'null', '[]', '5', '']) expect(parseReadMeta(j)).toEqual({ docType: null, box: null })
  })
  it('has a label for every type', () => {
    expect(TYPE_LABEL.ticket_or_pass).toBe('Pass or ticket')
    expect(Object.keys(TYPE_LABEL).sort()).toEqual([...DOC_TYPES].sort())
  })
})

const mkPage = (over: Partial<Page> = {}): Page => ({ id: 'p', index: 0, status: 'done', error: null, lines: [], model: 'cloud', readMs: 1, groupSuggestion: null, ...over })
const mkDoc = (over: Partial<Doc> = {}): Doc => ({ id: 'd', title: 't', subject: '', titleUserSet: false, titleSource: null, pageCount: 1, tags: [], updatedAt: new Date(), ...over })

describe('keywordType', () => {
  it.each([
    ['Receipt', 'receipt'], ['GREENWAY RECEIPT', 'receipt'], ['Chemistry worksheet', 'homework'], ['Math homework', 'homework'],
    ['Sticky note', 'sticky_note'], ['Gift card', 'gift_card'], ['Concert ticket', 'ticket_or_pass'], ['Bus pass', 'ticket_or_pass'],
  ])('%s -> %s', (s, t) => expect(keywordType(s)).toBe(t))
  it.each(['Passage notes', 'Lecture notes', '', 'Bypass'])('%j matches nothing', (s) => expect(keywordType(s)).toBeNull())
})

describe('detectedType', () => {
  it('uses the first page by lowest index, not array order', () => {
    const ps = [mkPage({ id: 'b', index: 1, docType: 'receipt' }), mkPage({ id: 'a', index: 0, docType: 'homework' })]
    expect(detectedType(ps, '')).toBe('homework')
  })
  it('ignores a first page that is still reading or has an invalid type, and falls to the subject', () => {
    expect(detectedType([mkPage({ status: 'reading', docType: 'receipt' })], 'Gift card')).toBe('gift_card')
    expect(detectedType([mkPage({ docType: 'x' as DocType })], 'Receipt')).toBe('receipt')
  })
  it('does not skip to a later page when the first has no type', () => {
    expect(detectedType([mkPage({ index: 0 }), mkPage({ id: 'b', index: 1, docType: 'receipt' })], '')).toBe('other')
  })
  it('is other with no pages and no keyword', () => {
    expect(detectedType([], 'Lecture notes')).toBe('other')
    expect(detectedType([], undefined as unknown as string)).toBe('other')
  })
})

describe('effectiveType', () => {
  it('the user choice beats the model type', () => {
    expect(effectiveType(mkDoc({ docTypeUser: 'receipt' }), [mkPage({ docType: 'homework' })])).toBe('receipt')
  })
  it('null user choice falls back to the first page', () => {
    expect(effectiveType(mkDoc({ docTypeUser: null }), [mkPage({ docType: 'homework' })])).toBe('homework')
  })
  it('a manual choice survives the page turning from reading to done with another type', () => {
    const d = mkDoc({ docTypeUser: 'gift_card' })
    expect(effectiveType(d, [mkPage({ status: 'reading' })])).toBe('gift_card')
    expect(effectiveType(d, [mkPage({ docType: 'receipt' })])).toBe('gift_card')
  })
  it('uses the subject keyword when no page has a type', () => {
    expect(effectiveType(mkDoc({ subject: 'Receipt' }), [mkPage()])).toBe('receipt')
    expect(effectiveType(mkDoc({ subject: 'Lecture notes' }), [mkPage()])).toBe('other')
  })
})
