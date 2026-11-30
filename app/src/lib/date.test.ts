import { afterEach, describe, expect, it, vi } from 'vitest'
import { shortDate, stubDate } from './date'

const now = new Date('2026-11-26T12:00:00Z')
const at = (ms: number) => new Date(now.getTime() - ms)

describe('shortDate', () => {
  it('shows month and day this year', () => expect(shortDate(at(3 * 86400_000), now)).toBe('Nov 23'))
  it('adds the year for other years', () => expect(shortDate(new Date(2025, 10, 26), now)).toBe('Nov 26, 2025'))
  it('never says ago', () => expect(shortDate(at(60_000), now)).not.toMatch(/ago|now/))
})

const cases = [
  ['Dec 3', 'Dec 3'],
  ['Dec. 3rd', 'Dec 3'],
  ['December 3, 2026', 'Dec 3'],
  ['Sept 3 7:30 PM', 'Sep 3'],
  ['2026-12-03', 'Dec 3'],
  ['12/3/2026', 'Dec 3'],
  ['Dec 3 – Dec 5', 'Dec 3'],
  ['Dec 3-5', 'Dec 3'],
  ['2025-12-03', 'Dec 3, 2025'],
  ['Fri eve', 'Fri eve'],
  ['Dec 45', 'Dec 45'],
  ['Marching 3', 'Marching 3'],
]

describe('stubDate', () => {
  const doc = new Date(2026, 10, 22)
  it.each(cases)('%s reads %s', (raw, want) => expect(stubDate(raw, doc, now)).toBe(want))
  it.each([undefined, '', '  '])('falls back to the document date for %j', (raw) => expect(stubDate(raw, doc, now)).toBe('Nov 22'))
})

// WebKit returns Invalid Date for "Dec 6" where V8 returns a 2001 date, so stubDate must never parse strings with Date.
describe('stubDate without Date string parsing', () => {
  afterEach(() => vi.unstubAllGlobals())
  it.each(cases)('%s reads %s', (raw, want) => {
    const Real = Date
    class NoParse extends Real {
      constructor(...a: unknown[]) {
        if (typeof a[0] === 'string') throw new Error(`parsed ${a[0]}`)
        super(...(a as []))
      }
      static parse(s: string): number { throw new Error(`parsed ${s}`) }
    }
    const doc = new Real(2026, 10, 22)
    vi.stubGlobal('Date', NoParse)
    expect(stubDate(raw, doc, now)).toBe(want)
  })
})
