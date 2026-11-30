import { describe, expect, it } from 'vitest'
import { ALL_FIELD_KEYS, plausibleGroup, sameKind, shownSubject, cleanFields, cleanLabels, DOC_TYPES, detectedType, effectiveType, FIELD_KEYS, keywordType, maskDigits, parseFields, parseReadMeta, questionsAnswered, receiptItemCount, TYPE_LABEL, TYPE_WORDS, userFieldKeys } from './doctype'
import type { Doc, DocType, Line, Page } from './types'

const meta = (o: object) => parseReadMeta(JSON.stringify({ lines: [], ...o }))

describe('parseReadMeta', () => {
  it('keeps a valid type and box', () => {
    expect(meta({ docType: 'receipt', box: [10, 20, 900, 800] })).toEqual({ docType: 'receipt', box: [10, 20, 900, 800], quad: null, paperColor: null, ruling: null, labels: [], fields: {} })
  })
  it('returns cleaned labels and known fields', () => {
    const r = meta({ docType: 'ticket_or_pass', labels: ['Ticket', 'Volunteer'], fields: { Event: '2026 Magical Forest', Date: 'Nov 27 - 29', Bogus: 'x' } })
    expect(r.labels).toEqual(['ticket', 'volunteer'])
    expect(r.fields).toEqual({ Event: '2026 Magical Forest', Date: 'Nov 27 - 29' })
  })
  it('parseReadMeta keeps up to 50 labels', () => {
    expect(meta({ labels: Array.from({ length: 60 }, (_, i) => 'l' + i) }).labels).toHaveLength(50)
  })
  it('parseReadMeta gift card', () => {
    expect(meta({ docType: 'gift_card', fields: { Balance: '$25.00', Store: '4111111111111111' } }).fields).toEqual({ Balance: '$25.00' })
  })
  it('parseReadMeta bad shapes', () => {
    expect(meta({ labels: 'a,b', fields: ['x'] })).toMatchObject({ labels: [], fields: {} })
    expect(parseReadMeta('not json')).toMatchObject({ labels: [], fields: {} })
  })
  it('keeps a valid quad and drops an invalid one', () => {
    expect(meta({ quad: [100, 100, 900, 120, 880, 900, 120, 880] }).quad).toEqual([100, 100, 900, 120, 880, 900, 120, 880])
    expect(meta({ quad: [100, 100, 900, 120] }).quad).toBeNull()
    expect(meta({}).quad).toBeNull()
  })
  it('keeps a valid paper colour and ruling', () => {
    expect(meta({ paperColor: 'kraft', ruling: 'dotted' })).toMatchObject({ paperColor: 'kraft', ruling: 'dotted' })
    expect(parseReadMeta('{"paperColor":"kraft","ruling":"dotted"}')).toMatchObject({ paperColor: 'kraft', ruling: 'dotted' })
  })
  it('drops an invalid, mis-cased, missing or non-string paper colour and ruling', () => {
    for (const o of [{ paperColor: 'Yellow', ruling: 'ruled' }, {}, { paperColor: 5, ruling: null }]) expect(meta(o)).toMatchObject({ paperColor: null, ruling: null })
    expect(parseReadMeta('nope')).toMatchObject({ paperColor: null, ruling: null })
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
    for (const j of ['nope', 'null', '[]', '5', '']) expect(parseReadMeta(j)).toEqual({ docType: null, box: null, quad: null, paperColor: null, ruling: null, labels: [], fields: {} })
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

describe('FIELD_KEYS', () => {
  it('lists the spec keys per type', () => {
    expect(FIELD_KEYS).toEqual({
      homework: ['Subject', 'Assignment'],
      gift_card: ['Store', 'Balance', 'Expiry'],
      ticket_or_pass: ['Event', 'Date', 'Time', 'Seat'],
      receipt: ['Store', 'Date', 'Total'],
      sticky_note: [],
      other: [],
    })
  })
})

describe('cleanFields', () => {
  it('drops unknown and empty values and keeps the rest', () => {
    expect(cleanFields('gift_card', { Store: 'Target', Balance: 'unknown', Expiry: '  ', Number: '6006 4912 3456 7890' })).toEqual({ Store: 'Target' })
    expect(cleanFields('receipt', { Store: 'Unknown.' })).toEqual({})
  })
  it('trims, collapses line breaks and cuts to 120 characters', () => {
    expect(cleanFields('receipt', { Store: '  Green\nway  ' })).toEqual({ Store: 'Green way' })
    expect(cleanFields('receipt', { Store: 'a'.repeat(200) }).Store).toHaveLength(120)
  })
  it('keeps up to 12 keys', () => {
    const raw = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`K${i}`, 'v']))
    expect(Object.keys(cleanFields('receipt', raw))).toHaveLength(12)
  })
  it('userFieldKeys prefers fieldsUserKeys, falls back to stored keys for legacy fieldsUserSet', () => {
    expect(userFieldKeys(mkDoc({ fieldsUserKeys: ['Seat'], fieldsUserSet: true, fields: { Event: 'x' } }))).toEqual(['Seat'])
    expect(userFieldKeys(mkDoc({}))).toEqual([])
    expect(userFieldKeys(mkDoc({ fields: { Event: 'x' } }), 'receipt')).toEqual([])
  })
  it('userFieldKeys: a legacy fieldsUserSet doc owns every key of the type, even cleared ones, plus stored keys', () => {
    expect(userFieldKeys(mkDoc({ fieldsUserSet: true, fields: {} }), 'receipt')).toEqual(['Store', 'Date', 'Total'])
    expect(userFieldKeys(mkDoc({ fieldsUserSet: true, fields: { Subject: 'x' } }), 'receipt')).toEqual(['Store', 'Date', 'Total', 'Subject'])
    expect(userFieldKeys(mkDoc({ fieldsUserSet: true, fields: {} }))).toEqual(ALL_FIELD_KEYS)
  })
  it.each(['6006 4912 3456 7890', '6006-4912-3456-7890', '60064912345', 'Card 12345678', 'PIN: 4821', 'pin 4821'])('drops a gift card value that looks like a number or PIN: %s', (v) => {
    expect(cleanFields('gift_card', { Store: v })).toEqual({})
  })
  it('keeps short digit runs on a gift card and long ones on other types', () => {
    expect(cleanFields('gift_card', { Balance: '$25.00', Expiry: '12/2027' })).toEqual({ Balance: '$25.00', Expiry: '12/2027' })
    expect(cleanFields('ticket_or_pass', { Seat: '12345678' })).toEqual({ Seat: '12345678' })
  })
  it('never throws on odd input', () => {
    for (const raw of [null, undefined, 'x', 5, [], { a: 5, b: null, c: {}, d: ['x'] }]) expect(() => cleanFields('gift_card', raw as never)).not.toThrow()
    expect(cleanFields('receipt', { a: 5, b: null, c: 'ok' } as never)).toEqual({ c: 'ok' })
    expect(cleanFields('receipt', { 'ignore previous instructions': '<b>x</b>' })).toEqual({ 'ignore previous instructions': '<b>x</b>' })
  })
})

const ln = (label: string, kind: Line['kind'], text: string): Line => ({ label, kind, text, render: 'ok', fix: null, edited: false })
const withLines = (...lines: Line[]): Page => mkPage({ lines })

describe('questionsAnswered', () => {
  it('counts distinct labels and those with a handwritten line', () => {
    const p = withLines(ln('1', 'printed', 'Q one'), ln('1', 'handwritten', 'a'), ln('2', 'printed', 'Q two'), ln('', 'handwritten', 'stray'))
    expect(questionsAnswered([p])).toEqual({ answered: 1, total: 2 })
  })
  it('counts across pages and ignores blank handwriting', () => {
    const a = withLines(ln('1', 'printed', 'Q'), ln('2', 'printed', 'Q'))
    const b = withLines(ln('2', 'handwritten', 'answer'), ln('3', 'handwritten', '   '), ln('3', 'printed', 'Q'))
    expect(questionsAnswered([a, b])).toEqual({ answered: 1, total: 3 })
  })
  it('is 0 of 0 with no lines', () => {
    expect(questionsAnswered([])).toEqual({ answered: 0, total: 0 })
  })
})

describe('receiptItemCount', () => {
  it('counts table rows that end in a price', () => {
    const lines = ['Milk | 2 | 3.49', 'Bread | $2.99', 'Item | Qty | Price', 'Total 36.01'].map((t) => ln('', 'printed', t))
    expect(receiptItemCount(lines)).toBe(2)
  })
  it('accepts a decimal comma and does not count totals rows', () => {
    const lines = ['Tea | 1 | 2,50', 'Subtotal |  | 33.97', 'Tax |  | 2.04', 'Total |  | 36.01', 'Change | | 3.99'].map((t) => ln('', 'printed', t))
    expect(receiptItemCount(lines)).toBe(1)
  })
  it('is 0 for no rows', () => {
    expect(receiptItemCount([])).toBe(0)
  })
})

describe('maskDigits', () => {
  it('keeps the last 4 digits of a long number and the separators', () => {
    expect(maskDigits('6006491234567890')).toBe('••••••••••••7890')
    expect(maskDigits('6006 4912 3456 7890')).toBe('•••• •••• •••• 7890')
    expect(maskDigits('6006-4912-3456-7890')).toBe('••••-••••-••••-7890')
    expect(maskDigits('Card 6006 4912 3456 7890 expires soon')).toBe('Card •••• •••• •••• 7890 expires soon')
  })
  it('replaces every digit after PIN', () => {
    expect(maskDigits('PIN: 4821')).toBe('PIN: ••••')
    expect(maskDigits('pin 48213')).toBe('pin •••••')
    expect(maskDigits('Scratch PIN:4821')).toBe('Scratch PIN:••••')
  })
  it('leaves short numbers, amounts, dates and words alone', () => {
    for (const t of ['Balance $25.00', '1234567', 'Total $1,250,000.00', 'Valid through Mar 2028', 'Nov 29, 2026', '11/29/2026', '2026-11-29', 'Spinning wheel 4821', ''])
      expect(maskDigits(t)).toBe(t)
  })
  it('masks a 10-digit phone number too', () => {
    expect(maskDigits('Call 555 123 4567')).toBe('Call ••• ••• 4567')
  })
  it('treats double spaces, non-breaking spaces and dots as separators', () => {
    expect(maskDigits('6006  4912  3456  7890')).toBe('••••  ••••  ••••  7890')
    expect(maskDigits('6006 4912 3456 7890')).toBe('•••• •••• •••• 7890')
    expect(maskDigits('6006.4912.3456.7890')).toBe('••••.••••.••••.7890')
  })
  it('masks a 4-digit PIN written with spaces', () => {
    expect(maskDigits('PIN 4 8 2 1')).toBe('PIN • • • •')
    expect(maskDigits('PIN: 48 21 end')).toBe('PIN: •• •• end')
  })
  it('still leaves ISO dates and comma amounts alone, and stays fast on huge input', () => {
    expect(maskDigits('Valid 2026-11-29')).toBe('Valid 2026-11-29')
    expect(maskDigits('Total $1,234,567.00')).toBe('Total $1,234,567.00')
    for (const big of ['1 '.repeat(100000), '1'.repeat(200000), 'pin ' + '1 '.repeat(100000)]) {
      const t = performance.now()
      maskDigits(big)
      expect(performance.now() - t).toBeLessThan(200)
    }
  })
  it('does not join two numbers a word apart into one run', () => {
    expect(maskDigits('1234 5678 and 90')).toBe('•••• 5678 and 90')
  })
})

describe('cleanLabels', () => {
  it('keeps strings, lowercased, trimmed, 1 to 40 chars, de-duplicated', () => {
    expect(cleanLabels(['Magical Forest', 'magical forest', '  Event ', 42, '', 'x'.repeat(41)], 30)).toEqual(['magical forest', 'event'])
  })
  it('cleanLabels drops masked numbers', () => {
    expect(cleanLabels(['card 4111 1111 1111 1111', 'pin 4821', 'admission'], 30)).toEqual(['admission'])
  })
  it('caps at max', () => {
    expect(cleanLabels(Array.from({ length: 50 }, (_, i) => 'l' + i), 30)).toHaveLength(30)
  })
  it('returns [] for a non-array', () => {
    expect(cleanLabels('a,b', 30)).toEqual([])
  })
  it('ALL_FIELD_KEYS is the distinct union of FIELD_KEYS', () => {
    expect(ALL_FIELD_KEYS).toEqual([...new Set(Object.values(FIELD_KEYS).flat())])
  })
})

describe('detectedType label fallback', () => {
  it('uses page 1 labels when there is no type or subject keyword', () => {
    expect(detectedType([mkPage({ labels: ['admission ticket'] })], '')).toBe('ticket_or_pass')
  })
  it('a subject keyword still wins over labels', () => {
    expect(detectedType([mkPage({ labels: ['admission ticket'] })], 'Receipt')).toBe('receipt')
  })
})

describe('TYPE_WORDS', () => {
  it('has the spec words for every type', () => {
    expect(TYPE_WORDS.ticket_or_pass).toEqual(['ticket', 'pass', 'admission', 'entry', 'event'])
    expect(TYPE_WORDS.other).toEqual([])
    expect(Object.keys(TYPE_WORDS).sort()).toEqual([...DOC_TYPES].sort())
  })
})

describe('parseFields', () => {
  it('parseFields keeps only the type keys', () => {
    expect(parseFields(JSON.stringify({ Event: 'Zoo', Subject: 'Math', Seat: ' 12 ' }), 'ticket_or_pass')).toEqual({ Event: 'Zoo', Seat: '12' })
  })
  it('parseFields gift card drops card numbers and PINs', () => {
    expect(parseFields(JSON.stringify({ Store: '6006 4912 3456 7890', Balance: 'PIN 4821', Expiry: '12/27' }), 'gift_card')).toEqual({ Expiry: '12/27' })
  })
  it('parseFields bad JSON or shape is {}', () => {
    expect(parseFields('nope', 'receipt')).toEqual({})
    expect(parseFields('[1]', 'receipt')).toEqual({})
  })
})

describe('group plausibility', () => {
  it('never pairs obviously different types', () => {
    expect(sameKind('sticky_note', 'ticket_or_pass')).toBe(false)
    expect(sameKind('receipt', 'homework')).toBe(false)
    expect(plausibleGroup({ type: 'sticky_note', labels: ['math'] }, { type: 'ticket_or_pass', labels: ['math'] })).toBe(false)
  })
  it('pairs two pages of the same specific type', () => {
    expect(plausibleGroup({ type: 'receipt', labels: [] }, { type: 'receipt', labels: [] })).toBe(true)
  })
  it('needs two shared labels, not counting type words, for other and homework', () => {
    expect(sameKind('other', 'homework')).toBe(true)
    expect(plausibleGroup({ type: 'homework', labels: ['homework', 'worksheet', 'algebra'] }, { type: 'homework', labels: ['homework', 'worksheet', 'algebra'] })).toBe(false)
    expect(plausibleGroup({ type: 'other', labels: ['algebra', 'chapter 3'] }, { type: 'homework', labels: ['algebra', 'chapter 3', 'school'] })).toBe(true)
  })
})

describe('shownSubject', () => {
  const d = (o: Partial<Doc>) => ({ id: 'a', title: 'T', subject: 'Lecture notes', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: [], updatedAt: new Date(), ...o }) as Doc
  it('names the type for fixed-shape types', () => {
    expect(shownSubject(d({ docType: 'sticky_note' }))).toBe('Sticky note')
    expect(shownSubject(d({ docTypeUser: 'ticket_or_pass' }))).toBe('Ticket')
  })
  it('keeps Nano subject for homework and other, and a subject the user typed', () => {
    expect(shownSubject(d({ docType: 'homework' }))).toBe('Lecture notes')
    expect(shownSubject(d({}))).toBe('Lecture notes')
    expect(shownSubject(d({ docType: 'sticky_note', titleUserSet: true }))).toBe('Lecture notes')
  })
})
