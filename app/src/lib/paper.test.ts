import { describe, expect, it } from 'vitest'
import { contrast, PAPER_COLORS, PAPER_TINT, RULINGS } from './paper'

describe('paper', () => {
  it('lists the values', () => {
    expect(PAPER_COLORS).toEqual(['white', 'cream', 'yellow', 'pink', 'blue', 'green', 'orange', 'grey', 'kraft', 'other'])
    expect(RULINGS).toEqual(['lined', 'dotted', 'grid', 'blank'])
  })
  it('contrast is the WCAG ratio', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1)
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 1)
    expect(contrast('#777777', '#777777')).toBeCloseTo(1, 5)
  })
  it.each(Object.entries(PAPER_TINT))('%s tint holds ink and muted text at 4.5:1', (_, tint) => {
    expect(contrast(tint!, '#1b2117')).toBeGreaterThanOrEqual(4.5)
    expect(contrast(tint!, '#565d4b')).toBeGreaterThanOrEqual(4.5)
  })
  it('has no tint for white or other', () => {
    expect(PAPER_TINT.white).toBeUndefined()
    expect(PAPER_TINT.other).toBeUndefined()
  })
})
