import { describe, expect, it } from 'vitest'
import { DOC_TYPES, parseReadMeta, TYPE_LABEL } from './doctype'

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
