import { describe, expect, it } from 'vitest'
import type { Line } from '@/lib/types'
import { lineEditPatch } from './docs'

const line = (text: string): Line => ({ label: 'Q1', kind: 'printed', text, render: 'ok', fix: null, edited: false })

describe('lineEditPatch', () => {
  it('changes only index i and marks it edited', () => {
    const lines = [line('a'), line('b'), line('c')]
    const out = lineEditPatch(lines, 1, 'x')
    expect(out[0]).toBe(lines[0])
    expect(out[2]).toBe(lines[2])
    expect(out[1]).toEqual({ ...line('x'), edited: true })
  })
  it('recomputes render from renderCheck', () => {
    expect(lineEditPatch([line('a')], 0, '$\frac{1}{$')[0].render).toBe('failed')
  })
  it('an applied fix records its source and is not an edit', () => {
    expect(lineEditPatch([line('a')], 0, 'b', 'cloud')[0]).toMatchObject({ text: 'b', fix: 'cloud', edited: false })
  })
})
