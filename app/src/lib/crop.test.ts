import { describe, expect, it } from 'vitest'
import { cropRect, frameAspect } from './crop'

describe('cropRect', () => {
  it('pads 1.5% per side and converts to pixels', () => {
    expect(cropRect([100, 200, 600, 700], 1000, 800)).toEqual({ x: 185, y: 68, w: 530, h: 424 })
  })
  it('clamps a box that fills or overflows the photo', () => {
    expect(cropRect([0, 0, 1000, 1000], 1000, 800)).toEqual({ x: 0, y: 0, w: 1000, h: 800 })
    expect(cropRect([-50, -50, 1200, 1200], 1000, 800)).toEqual({ x: 0, y: 0, w: 1000, h: 800 })
  })
  it('rejects an inverted box', () => {
    expect(cropRect([600, 200, 100, 700], 1000, 800)).toBeNull()
    expect(cropRect([100, 700, 600, 200], 1000, 800)).toBeNull()
  })
  it('rejects a box under 4% of the photo and accepts one just over', () => {
    expect(cropRect([100, 100, 150, 150], 1000, 800)).toBeNull()
    expect(cropRect([100, 100, 300, 300], 1000, 800)).not.toBeNull()
  })
  it('rejects missing, non-finite and malformed boxes', () => {
    expect(cropRect(null, 1000, 800)).toBeNull()
    expect(cropRect(undefined, 1000, 800)).toBeNull()
    expect(cropRect([1, 2, NaN, 4], 1000, 800)).toBeNull()
    expect(cropRect([1, 2, 3] as never, 1000, 800)).toBeNull()
  })
  it('rejects a photo with no size', () => {
    expect(cropRect([100, 100, 900, 900], 0, 800)).toBeNull()
    expect(cropRect([100, 100, 900, 900], 1000, 0)).toBeNull()
  })
})

describe('frameAspect', () => {
  const wide = { x: 0, y: 0, w: 200, h: 100 }
  const tall = { x: 0, y: 0, w: 100, h: 200 }
  it('gift card is 1.586, turned over when the crop is portrait', () => {
    expect(frameAspect('gift_card', wide)).toBe(1.586)
    expect(frameAspect('gift_card', tall)).toBeCloseTo(1 / 1.586)
  })
  it('pass or ticket clamps the crop aspect', () => {
    expect(frameAspect('ticket_or_pass', { x: 0, y: 0, w: 120, h: 100 })).toBe(2)
    expect(frameAspect('ticket_or_pass', { x: 0, y: 0, w: 500, h: 100 })).toBe(3.2)
    expect(frameAspect('ticket_or_pass', { x: 0, y: 0, w: 80, h: 100 })).toBe(0.5)
    expect(frameAspect('ticket_or_pass', { x: 0, y: 0, w: 250, h: 100 })).toBe(2.5)
  })
  it('receipt clamps to 0.2 to 0.6', () => {
    expect(frameAspect('receipt', { x: 0, y: 0, w: 10, h: 100 })).toBe(0.2)
    expect(frameAspect('receipt', { x: 0, y: 0, w: 90, h: 100 })).toBe(0.6)
    expect(frameAspect('receipt', { x: 0, y: 0, w: 40, h: 100 })).toBe(0.4)
  })
})
