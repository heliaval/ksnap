import { describe, expect, it } from 'vitest'
import { bgProfile } from './bgProfile'

const env = { width: 1280, coarse: false, cores: 8, dpr: 2 }

describe('bgProfile', () => {
  it('keeps desktop values', () => {
    const p = bgProfile(env)
    expect(p.phone).toBe(false)
    expect(p.slats).toEqual({ slatWidth: 12, slatHeight: 34, gap: 4 })
    expect(p.speed).toBeUndefined()
    expect(p.dpr).toBe(1.5)
  })
  it('treats narrow or coarse screens as phones with bigger, slower slats', () => {
    for (const e of [{ ...env, width: 390 }, { ...env, coarse: true }]) {
      const p = bgProfile(e)
      expect(p.phone).toBe(true)
      expect(p.slats.slatWidth).toBeGreaterThan(12)
      expect(p.speed).toBeLessThan(0.6)
      expect(p.strands.lineCount).toBeLessThan(5)
    }
  })
  it('caps dpr at 1.5, and at 1 on 4 cores or fewer', () => {
    expect(bgProfile({ ...env, width: 390, dpr: 3 }).dpr).toBe(1.5)
    expect(bgProfile({ ...env, width: 390, dpr: 3, cores: 4 }).dpr).toBe(1)
    expect(bgProfile({ ...env, width: 390, dpr: 1, cores: 8 }).dpr).toBe(1)
  })
})
