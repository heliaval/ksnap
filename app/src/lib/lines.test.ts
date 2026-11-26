import { describe, expect, it } from 'vitest'
import { groupByLabel, parseReadResponse, ReadParseError } from './lines'
import type { Line } from './types'

const L = (label: string): Line => ({ label, kind: 'printed', text: '', render: 'ok', fix: null, edited: false })

describe('lines', () => {
  it('parses a response', () => {
    const r = parseReadResponse('{"lines":[{"label":"15","kind":"handwritten","text":"the saturated molecule"}]}')
    expect(r).toEqual([{ label: '15', kind: 'handwritten', text: 'the saturated molecule', render: 'ok', fix: null, edited: false }])
  })
  it('defaults unknown kind to handwritten', () => {
    expect(parseReadResponse('{"lines":[{"label":"1","kind":"x","text":"a"}]}')[0].kind).toBe('handwritten')
  })
  it('flags failed math', () => {
    expect(parseReadResponse('{"lines":[{"label":"1","kind":"printed","text":"$\\\\frac{1}{2$"}]}')[0].render).toBe('failed')
  })
  it('throws ReadParseError on invalid JSON', () => {
    expect(() => parseReadResponse('{"lines":[{"label":"1","kind":"x","text":"\\vec{v}"}]}')).toThrow(ReadParseError)
  })
  it('groups consecutive labels', () => {
    const g = groupByLabel([L('15'), L('15'), L('16')])
    expect(g.map((x) => [x.label, x.lines.length])).toEqual([['15', 2], ['16', 1]])
  })
})
