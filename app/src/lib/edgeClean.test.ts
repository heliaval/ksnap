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
  // inside the border band (4% of the shorter side = 6 px), like the leftover of a loose outline
  const isSurface = (x: number, y: number) => x < 5 || y < 4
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

  it('skips the cleanup when the fill would whiten more than maxShare', () => {
    // a dark card filling the middle third poisons the paper estimate: everything light reads as surface
    const img = make((x, y) => (x > 60 && x < 140 && y > 40 && y < 110 ? [20, 20, 20] : PAPER))
    const before = img.data.slice()
    expect(cleanEdges(img, 60, 0.05)).toBe(false)
    expect(img.data).toEqual(before)
  })

  it('keeps ruled lines and the handwriting on them, except inside the border band', () => {
    const B = 6 // 4% of the shorter side
    const isRule = (x: number, y: number) => y % 15 === 7 || x === 30 // blue rules edge to edge, red margin top to bottom
    const isInk = (x: number, y: number) => (x >= 60 && x <= 62 && y > 20 && y < 130) || (y >= 50 && y <= 51 && x > 40 && x < 170)
    const color = (x: number, y: number): [number, number, number] =>
      isInk(x, y) ? [15, 15, 20] : x === 30 ? [230, 140, 140] : isRule(x, y) ? [205, 205, 255] : [255, 255, 255]
    const img = make(color)
    expect(cleanEdges(img)).toBe(true)
    const inBand = (x: number, y: number) => x < B || y < B || x >= W - B || y >= H - B
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      expect(px(img, x, y)).toEqual(inBand(x, y) ? [255, 255, 255] : color(x, y))
  })
})
