import { describe, expect, it } from 'vitest'
import { mathSegments, renderCheck } from './latex'

describe('latex', () => {
  it('accepts valid math and plain text', () => {
    expect(renderCheck('$\\frac{1}{2}$')).toEqual({ ok: true })
    expect(renderCheck('plain words')).toEqual({ ok: true })
  })
  it('rejects broken math', () => {
    expect(renderCheck('$\\frac{1}{2$').ok).toBe(false)
  })
  it('rejects an unbalanced $', () => {
    expect(renderCheck('cost is $5')).toMatchObject({ ok: false, error: 'Unbalanced $' })
  })
  it('lists math segments', () => {
    expect(mathSegments('a $x$ b $$y$$')).toEqual(['x', 'y'])
  })
})
