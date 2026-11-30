import { describe, expect, it } from 'vitest'
import { cleanEdges } from './edgeClean'

const W = 200, H = 150
const make = (fill: (x: number, y: number) => [number, number, number]) => {
  const data = new Uint8ClampedArray(W * H * 4)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = 4 * (y * W + x)
    ;[data[o], data[o + 1], data[o + 2]] = fill(x, y)
    data[o + 3] = 255
  }
  return { data, width: W, height: H }
}
const px = (img: { data: Uint8ClampedArray }, x: number, y: number) => Array.from(img.data.slice(4 * (y * W + x), 4 * (y * W + x) + 3))

describe('cleanEdges', () => {
  const PAPER: [number, number, number] = [245, 225, 120]
  const isSurface = (x: number, y: number) => x < 20 || y < 15
  const isInk = (x: number, y: number) => (y === 70 && x > 40 && x < 160) || (x === 100 && y > 40 && y < 110)
  // noisy dark granite along the top and left edges, paper with an ink cross inside
  const scene = () => make((x, y) => {
    if (isSurface(x, y)) { const n = (x * 7919 + y * 104729) % 50; return [30 + n, 28 + n, 35 + n] }
    return isInk(x, y) ? [10, 10, 10] : PAPER
  })

  it('whitens the surface strip and leaves paper and ink alone', () => {
    const img = scene()
    expect(cleanEdges(img)).toBe(true)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const want = isSurface(x, y) ? [255, 255, 255] : isInk(x, y) ? [10, 10, 10] : PAPER
      expect(px(img, x, y)).toEqual(want)
    }
  })

  it('whitens nothing on an all-kraft page', () => {
    const img = make((x, y) => { const n = (x + y) % 6; return [160 + n, 120 + n, 80 + n] })
    const before = img.data.slice()
    cleanEdges(img)
    expect(img.data).toEqual(before)
  })

  it('skips the cleanup when the fill would whiten more than 35%', () => {
    // a dark card filling the middle third poisons the paper estimate: everything light reads as surface
    const img = make((x, y) => (x > 60 && x < 140 && y > 40 && y < 110 ? [20, 20, 20] : PAPER))
    const before = img.data.slice()
    expect(cleanEdges(img)).toBe(false)
    expect(img.data).toEqual(before)
  })
})
