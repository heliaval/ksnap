import { describe, expect, it } from 'vitest'
import type { Quad } from './types'
import { applyH, coversPage, homography, parseQuad, warpSize } from './quad'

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

describe('homography', () => {
  const unit: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]]
  it('is the identity for the unit square onto itself', () => {
    const [x, y] = applyH(homography(unit, unit)!, 0.5, 0.5)
    expect(x).toBeCloseTo(0.5, 9)
    expect(y).toBeCloseTo(0.5, 9)
  })
  it('maps each corner onto its partner', () => {
    const src: [number, number][] = [[0, 0], [400, 0], [400, 300], [0, 300]]
    const dst: [number, number][] = [[120, 90], [880, 140], [860, 930], [100, 880]]
    const h = homography(src, dst)!
    src.forEach(([x, y], i) => {
      const [px, py] = applyH(h, x, y)
      expect(px).toBeCloseTo(dst[i][0], 6)
      expect(py).toBeCloseTo(dst[i][1], 6)
    })
  })
  it('is null when the source points are collinear', () => {
    expect(homography([[0, 0], [1, 0], [2, 0], [3, 0]], unit)).toBeNull()
  })
})

describe('warpSize', () => {
  const full: Quad = [0, 0, 1000, 0, 1000, 1000, 0, 1000]
  it('uses the photo size when it fits', () => expect(warpSize(full, 1024, 768)).toEqual({ w: 1024, h: 768 }))
  it('caps the long side at 1024', () => expect(warpSize(full, 2048, 1536)).toEqual({ w: 1024, h: 768 }))
  it('is null under 64 px', () => expect(warpSize([0, 0, 200, 0, 200, 200, 0, 200], 200, 200)).toBeNull())
})

describe('homography', () => {
  const unit: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]]
  it('is the identity for the unit square onto itself', () => {
    const [x, y] = applyH(homography(unit, unit)!, 0.5, 0.5)
    expect(x).toBeCloseTo(0.5, 9)
    expect(y).toBeCloseTo(0.5, 9)
  })
  it('maps each corner onto its partner', () => {
    const src: [number, number][] = [[0, 0], [400, 0], [400, 300], [0, 300]]
    const dst: [number, number][] = [[120, 90], [880, 140], [860, 930], [100, 880]]
    const h = homography(src, dst)!
    src.forEach(([x, y], i) => {
      const [px, py] = applyH(h, x, y)
      expect(px).toBeCloseTo(dst[i][0], 6)
      expect(py).toBeCloseTo(dst[i][1], 6)
    })
  })
  it('is null when the source points are collinear', () => {
    expect(homography([[0, 0], [1, 0], [2, 0], [3, 0]], unit)).toBeNull()
  })
})

describe('warpSize', () => {
  const full: Quad = [0, 0, 1000, 0, 1000, 1000, 0, 1000]
  it('uses the photo size when it fits', () => expect(warpSize(full, 1024, 768)).toEqual({ w: 1024, h: 768 }))
  it('caps the long side at 1024', () => expect(warpSize(full, 2048, 1536)).toEqual({ w: 1024, h: 768 }))
  it('is null under 64 px', () => expect(warpSize([0, 0, 200, 0, 200, 200, 0, 200], 200, 200)).toBeNull())
})
