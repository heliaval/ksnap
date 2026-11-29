import { describe, expect, it, vi } from 'vitest'
const fs = vi.hoisted(() => ({ updateDoc: vi.fn(async () => {}) }))
vi.mock('firebase/firestore', async (orig) => ({ ...(await orig<object>()), updateDoc: fs.updateDoc, doc: vi.fn(() => 'ref'), serverTimestamp: () => 'ts' }))
vi.mock('@/firebase', () => ({ db: {} }))
import type { Line } from '@/lib/types'
import { lineEditPatch, setDocType } from './docs'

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

describe('fixAllowed', () => {
  it('allows a fix only for the text it started from', async () => {
    const { fixAllowed } = await import('./docs')
    expect(fixAllowed(line('a'), 'a')).toBe(true)
    expect(fixAllowed(line('b'), 'a')).toBe(false)
    expect(fixAllowed(undefined, 'a')).toBe(false)
  })
})

describe('setDocType', () => {
  it('writes docTypeUser and updatedAt, and null for Automatic', async () => {
    await setDocType('u', 'd', 'receipt')
    expect(fs.updateDoc).toHaveBeenLastCalledWith('ref', { docTypeUser: 'receipt', updatedAt: 'ts' })
    await setDocType('u', 'd', null)
    expect(fs.updateDoc).toHaveBeenLastCalledWith('ref', { docTypeUser: null, updatedAt: 'ts' })
  })
})
