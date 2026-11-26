import { describe, expect, it } from 'vitest'
import { acceptsFile, fitSize } from './image'

describe('image', () => {
  it('fits the long side', () => {
    expect(fitSize(3024, 4032)).toEqual({ w: 768, h: 1024 })
    expect(fitSize(800, 600)).toEqual({ w: 800, h: 600 })
  })
  it('accepts only JPEG/PNG up to 25 MB', () => {
    const r = acceptsFile({ type: 'image/heic', size: 1 })
    expect(r.ok).toBe(false)
    expect(!r.ok && r.reason).toMatch(/JPEG or PNG/)
    expect(acceptsFile({ type: 'image/png', size: 1 })).toEqual({ ok: true })
    expect(acceptsFile({ type: 'image/png', size: 26 * 1024 * 1024 }).ok).toBe(false)
  })
})
