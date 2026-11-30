import { describe, expect, it } from 'vitest'
import { cleanEdges } from './edgeClean'

type RGB = [number, number, number]
const W = 200, H = 150
const make = (fill: (x: number, y: number) => RGB) => {
  const data = new Uint8ClampedArray(W * H * 4)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = 4 * (y * W + x)
    ;[data[o], data[o + 1], data[o + 2]] = fill(x, y)
    data[o + 3] = 255
  }
  return { data, width: W, height: H }
}
const px = (img: { data: Uint8ClampedArray }, x: number, y: number) => Array.from(img.data.slice(4 * (y * W + x), 4 * (y * W + x) + 3))
const hash = (x: number, y: number) => ((x * 7919 + y * 104729 + x * y * 31) >>> 0) % 1000 / 1000
const PAPER: RGB = [245, 225, 120]
const WHITE = [255, 255, 255]
const granite = (x: number, y: number): RGB => { const n = Math.floor(hash(x, y) * 50); return [30 + n, 28 + n, 35 + n] }
const isInk = (x: number, y: number) => (y === 70 && x > 40 && x < 160) || (x === 100 && y > 40 && y < 110)

describe('cleanEdges', () => {
  it('whitens a noisy wedge along the top up to a straight line and leaves paper and ink alone', () => {
    const edge = (x: number) => Math.round((12 * x) / (W - 1))
    const img = make((x, y) => (y < edge(x) ? granite(x, y) : isInk(x, y) ? [10, 10, 10] : PAPER))
    expect(cleanEdges(img)).toBe(true)
    for (let x = 0; x < W; x++) {
      let white = 0
      while (white < H && px(img, x, white).join() === WHITE.join()) white++
      expect(Math.abs(white - (edge(x) + 1))).toBeLessThanOrEqual(1)
      // one blended pixel at most, then the page exactly as it was
      for (let y = white + 1; y < H; y++) expect(px(img, x, y)).toEqual(isInk(x, y) ? [10, 10, 10] : PAPER)
    }
  })

  it('ignores light speckles in the granite along the left', () => {
    const img = make((x, y) => (x < 8 ? (hash(y, x) < 0.1 ? [243, 224, 122] : granite(x, y)) : PAPER))
    expect(cleanEdges(img)).toBe(true)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) expect(px(img, x, y)).toEqual(x <= 8 ? WHITE : PAPER)
  })

  it('removes a 4 px shadow at the right edge and nothing deeper', () => {
    const img = make((x, y) => (x >= W - 6 ? granite(x, y) : x >= W - 10 ? [90, 90, 90] : PAPER))
    expect(cleanEdges(img)).toBe(true)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) expect(px(img, x, y)).toEqual(x >= W - 11 ? WHITE : PAPER)
  })

  it('keeps ruled lines and ink that run to the border, and returns false', () => {
    const color = (x: number, y: number): RGB =>
      (x >= 60 && x <= 62) || (y >= 50 && y <= 51) ? [15, 15, 20] : x === 30 ? [230, 140, 140] : y % 15 === 7 ? [205, 205, 255] : [255, 255, 255]
    const img = make(color)
    const before = img.data.slice()
    expect(cleanEdges(img)).toBe(false)
    expect(img.data).toEqual(before)
  })

  it('leaves an all-paper page and a mild vignette alone', () => {
    for (const v of [0, 15]) {
      const img = make((x, y) => {
        const k = v * Math.max(Math.abs(x - W / 2) / (W / 2), Math.abs(y - H / 2) / (H / 2)) ** 4
        return [PAPER[0] - k, PAPER[1] - k, PAPER[2] - k]
      })
      const before = img.data.slice()
      expect(cleanEdges(img)).toBe(false)
      expect(img.data).toEqual(before)
    }
  })

  it('leaves a side whose boundary has no consistent line', () => {
    const edge = (x: number) => Math.floor(hash(x, 3) * 16)
    const img = make((x, y) => (y < edge(x) ? granite(x, y) : PAPER))
    const before = img.data.slice()
    expect(cleanEdges(img)).toBe(false)
    expect(img.data).toEqual(before)
  })

  it('leaves a background that is close to the paper colour', () => {
    const img = make((x) => (x < 8 ? [PAPER[0] - 10, PAPER[1] - 8, PAPER[2] - 6] : PAPER))
    const before = img.data.slice()
    expect(cleanEdges(img)).toBe(false)
    expect(img.data).toEqual(before)
  })

  it('antialiases the edge with exactly one blended pixel', () => {
    const img = make((x, y) => (y < (x < 100 ? 5 : 6) ? granite(x, y) : PAPER))
    expect(cleanEdges(img)).toBe(true)
    expect(px(img, 100, 5)).toEqual(WHITE)
    px(img, 100, 6).forEach((v, c) => expect(Math.abs(v - (PAPER[c] + (255 - PAPER[c]) / 2))).toBeLessThanOrEqual(2))
    expect(px(img, 100, 7)).toEqual(PAPER)
  })
})
