import { describe, expect, it } from 'vitest'
import { coversPage, parseQuad } from './quad'

describe('parseQuad', () => {
  it('keeps a valid tilted quad', () => {
    expect(parseQuad([100, 100, 900, 120, 880, 900, 120, 880])).toEqual([100, 100, 900, 120, 880, 900, 120, 880])
  })
  it('rounds and clamps to 0..1000', () => {
    expect(parseQuad([-5, 0.4, 1000.6, 0, 1000, 1000, 0, 1000])).toEqual([0, 0, 1000, 0, 1000, 1000, 0, 1000])
  })
  it.each([
    ['not an array', 'x'],
    ['null', null],
    ['length 7', [1, 2, 3, 4, 5, 6, 7]],
    ['length 9', [1, 2, 3, 4, 5, 6, 7, 8, 9]],
    ['NaN element', [100, 100, 900, 100, 900, NaN, 100, 900]],
    ['string element', [100, 100, 900, 100, 900, '900', 100, 900]],
    ['TL right of TR', [900, 100, 100, 100, 100, 900, 900, 900]],
    ['top below bottom', [100, 900, 900, 900, 900, 100, 100, 100]],
    ['rotated start (top-right first)', [880, 140, 860, 930, 100, 880, 120, 90]],
    ['concave', [100, 100, 900, 100, 900, 900, 800, 200]],
    ['zero area', [100, 100, 500, 100, 900, 100, 300, 100]],
    ['area under 4%', [0, 0, 150, 0, 150, 150, 0, 150]],
    ['aspect over 5', [0, 0, 1000, 0, 1000, 150, 0, 150]],
  ])('returns null for %s', (_n, raw) => {
    expect(parseQuad(raw)).toBeNull()
  })
})

describe('coversPage', () => {
  it('is true for a page-sized quad and false for a small item', () => {
    expect(coversPage([100, 100, 900, 120, 880, 900, 120, 880])).toBe(true)
    expect(coversPage([300, 300, 620, 300, 620, 620, 300, 620])).toBe(false)
  })
})
