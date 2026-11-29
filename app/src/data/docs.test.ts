import { beforeEach, describe, expect, it, vi } from 'vitest'
const fs = vi.hoisted(() => ({
  updateDoc: vi.fn(async () => {}),
  deleteDoc: vi.fn(async () => {}),
  getDocs: vi.fn(),
  commit: vi.fn(async () => {}),
  batches: [] as string[][],
  log: [] as string[],
}))
vi.mock('firebase/firestore', async (orig) => ({
  ...(await orig<object>()),
  updateDoc: fs.updateDoc,
  deleteDoc: fs.deleteDoc,
  getDocs: fs.getDocs,
  collection: (_p: unknown, name: string) => name,
  writeBatch: () => {
    const ops: string[] = []
    fs.batches.push(ops)
    return { delete: (r: string) => ops.push(r), commit: () => { fs.log.push('batch'); return fs.commit() } }
  },
  doc: vi.fn(() => 'ref'),
  serverTimestamp: () => 'ts',
}))
vi.mock('@/firebase', () => ({ db: {} }))
import type { Line } from '@/lib/types'
import { deleteDocument, lineEditPatch, setDocType, setFields } from './docs'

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

describe('setFields', () => {
  it('writes the cleaned map and marks it user set', async () => {
    await setFields('u', 'd', { Store: ' Target ', Balance: '', Seat: 'unknown' })
    expect(fs.updateDoc).toHaveBeenLastCalledWith('ref', { fields: { Store: 'Target' }, fieldsUserSet: true, updatedAt: 'ts' })
  })
  it('an empty map still marks it user set, so filing does not refill it', async () => {
    await setFields('u', 'd', {})
    expect(fs.updateDoc).toHaveBeenLastCalledWith('ref', { fields: {}, fieldsUserSet: true, updatedAt: 'ts' })
  })
})

describe('deleteDocument', () => {
  const snap = (n: number, name: string) => ({ docs: Array.from({ length: n }, (_, i) => ({ ref: `${name}${i}` })) })
  const kids = (pages: number, images: number) =>
    fs.getDocs.mockImplementation(async (c: string) => (c === 'pages' ? snap(pages, 'p') : snap(images, 'i')))
  beforeEach(() => {
    fs.batches.length = 0
    fs.log.length = 0
    fs.commit.mockClear()
    fs.deleteDoc.mockReset()
    fs.deleteDoc.mockImplementation(async () => { fs.log.push('doc') })
  })

  it('deletes the pages and photos before the document', async () => {
    kids(2, 2)
    await deleteDocument('u', 'd')
    expect(fs.batches).toEqual([['p0', 'p1', 'i0', 'i1']])
    expect(fs.log).toEqual(['batch', 'doc'])
  })
  it('splits more than 400 children into batches of at most 400', async () => {
    kids(500, 300)
    await deleteDocument('u', 'd')
    expect(fs.batches.map((b) => b.length)).toEqual([400, 400])
    expect(fs.log).toEqual(['batch', 'batch', 'doc'])
  })
  it('keeps the document and rejects when a child batch fails', async () => {
    kids(500, 0)
    fs.commit.mockRejectedValueOnce(new Error('offline'))
    await expect(deleteDocument('u', 'd')).rejects.toThrow('offline')
    expect(fs.deleteDoc).not.toHaveBeenCalled()
  })
  it('deletes an empty document without any batch', async () => {
    kids(0, 0)
    await deleteDocument('u', 'd')
    expect(fs.batches).toEqual([])
    expect(fs.deleteDoc).toHaveBeenCalledTimes(1)
  })
})
