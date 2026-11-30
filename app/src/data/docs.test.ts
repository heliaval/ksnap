import { beforeEach, describe, expect, it, vi } from 'vitest'
const fs = vi.hoisted(() => ({
  updateDoc: vi.fn(async () => {}),
  deleteDoc: vi.fn(async () => {}),
  getDocs: vi.fn(),
  getDoc: vi.fn(),
  readPage: vi.fn(),
  readFields: vi.fn(),
  txUpdate: vi.fn(),
  current: {} as Record<string, unknown>,
  commit: vi.fn(async () => {}),
  batches: [] as string[][],
  log: [] as string[],
}))
vi.mock('firebase/firestore', async (orig) => ({
  ...(await orig<object>()),
  updateDoc: fs.updateDoc,
  deleteDoc: fs.deleteDoc,
  getDocs: fs.getDocs,
  getDoc: fs.getDoc,
  query: (c: unknown) => c,
  orderBy: () => null,
  runTransaction: async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) =>
    fn({ get: async () => ({ exists: () => true, data: () => fs.current }), update: fs.txUpdate }),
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
vi.mock('@/ai/read', () => ({ readPage: fs.readPage, readFields: fs.readFields }))
import type { Line } from '@/lib/types'
import { backfillMeta, deleteDocument, fillTypedFields, lineEditPatch, refreshDoc, setDocType, setFields } from './docs'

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
    fs.getDocs.mockResolvedValue({ docs: [] })
    fs.current = { title: '', subject: '', tags: [] }
    await setDocType('u', 'd', 'receipt')
    expect(fs.updateDoc).toHaveBeenLastCalledWith('ref', { docTypeUser: 'receipt', updatedAt: 'ts' })
    await setDocType('u', 'd', null)
    expect(fs.updateDoc).toHaveBeenLastCalledWith('ref', { docTypeUser: null, updatedAt: 'ts' })
  })
})

describe('setFields', () => {
  it('setFields replaces only touched keys and records them', async () => {
    fs.current = { fields: { Subject: 'Math', Store: 'Target' }, fieldsUserKeys: ['Subject'] }
    await setFields('u', 'd', ['Store', 'Date', 'Total'], { Store: 'Costco' })
    expect(fs.txUpdate).toHaveBeenLastCalledWith('ref', { fields: { Subject: 'Math', Store: 'Costco' }, fieldsUserKeys: ['Subject', 'Store'], fieldsUserSet: true, updatedAt: 'ts' })
  })
  it('setFields records a cleared key', async () => {
    fs.current = { fields: { Store: 'Target' } }
    await setFields('u', 'd', ['Store', 'Date', 'Total'], {})
    expect(fs.txUpdate).toHaveBeenLastCalledWith('ref', { fields: {}, fieldsUserKeys: ['Store'], fieldsUserSet: true, updatedAt: 'ts' })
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

describe('refreshDoc', () => {
  const pages = (...ps: object[]) => fs.getDocs.mockResolvedValue({ docs: ps.map((p, i) => ({ id: 'p' + i, data: () => ({ index: i, status: 'done', lines: [], ...p }) })) })
  beforeEach(() => fs.txUpdate.mockClear())

  it('writes only the changed keys, without updatedAt', async () => {
    pages({ docType: 'receipt', labels: ['groceries'], fields: { Total: '$3' } })
    fs.current = { title: 'T', subject: '', tags: ['food'], docType: 'receipt', labels: [] }
    await refreshDoc('u', 'd')
    expect(fs.txUpdate).toHaveBeenCalledTimes(1)
    expect(fs.txUpdate).toHaveBeenCalledWith('ref', { labels: ['food', 'groceries', 'receipt', 'purchase', 'store', 'bill'], fields: { Total: '$3' } })
  })
  it('writes nothing when everything is equal', async () => {
    pages({ docType: 'receipt', labels: ['groceries'], fields: { Total: '$3' } })
    fs.current = { title: 'T', subject: '', tags: ['food'], docType: 'receipt', labels: ['food', 'groceries', 'receipt', 'purchase', 'store', 'bill'], fields: { Total: '$3' } }
    await refreshDoc('u', 'd')
    expect(fs.txUpdate).not.toHaveBeenCalled()
  })
  it('writes nothing when equal fields come back in another key order', async () => {
    pages({ docType: 'receipt', labels: ['groceries'], fields: { Store: 'Aldi', Total: '$3' } })
    fs.current = { title: 'T', subject: '', tags: ['food'], docType: 'receipt', labels: ['food', 'groceries', 'receipt', 'purchase', 'store', 'bill'], fields: { Total: '$3', Store: 'Aldi' } }
    await refreshDoc('u', 'd')
    expect(fs.txUpdate).not.toHaveBeenCalled()
  })
  it('never touches user fields or docTypeUser', async () => {
    pages({ docType: 'receipt', fields: { Total: '$3' } })
    fs.current = { title: 'T', subject: '', tags: [], docTypeUser: 'homework', fieldsUserSet: true, fields: { Subject: 'Mine' } }
    await refreshDoc('u', 'd')
    const patch = fs.txUpdate.mock.calls[0][1]
    expect(patch).not.toHaveProperty('docTypeUser')
    expect(patch).toEqual({ docType: 'receipt', labels: ['homework', 'worksheet', 'assignment', 'school'] }) // fields equal the stored user fields, so no write
  })
})

describe('backfillMeta', () => {
  const firstPage = (p: object) => fs.getDocs.mockResolvedValue({ docs: [{ id: 'p0', data: () => ({ index: 0, status: 'done', lines: [], ...p }) }] })
  const image = (jpeg: string | undefined) => fs.getDoc.mockResolvedValue({ data: () => (jpeg ? { jpeg } : undefined) })
  const reads = (r: object) => fs.readPage.mockResolvedValue({ lines: [], docType: null, labels: [], fields: {}, ...r })
  beforeEach(() => {
    fs.updateDoc.mockClear()
    fs.txUpdate.mockClear()
    fs.readPage.mockReset()
    fs.current = { title: 'T', subject: '', tags: [] }
  })

  it('writes labels and fields, plus docType when the page had none, then refreshes the doc', async () => {
    firstPage({})
    image('AAAA')
    reads({ docType: 'ticket_or_pass', labels: ['magical forest'], fields: { Event: 'Forest' } })
    await backfillMeta('u', 'd')
    expect(fs.readPage).toHaveBeenCalledWith('AAAA')
    expect(fs.updateDoc).toHaveBeenCalledWith('ref', { labels: ['magical forest'], fields: { Event: 'Forest' }, docType: 'ticket_or_pass', fieldsFor: ['ticket_or_pass'] })
    expect(fs.txUpdate).toHaveBeenCalled() // refreshDoc ran
  })
  it('keeps the page docType it already had', async () => {
    firstPage({ docType: 'receipt' })
    image('AAAA')
    reads({ docType: 'ticket_or_pass', labels: ['x'] })
    await backfillMeta('u', 'd')
    expect(fs.updateDoc).toHaveBeenCalledWith('ref', { labels: ['x'], fields: {}, fieldsFor: ['ticket_or_pass'] })
  })
  it('a read with no labels writes labels: [] so it is not read again', async () => {
    firstPage({})
    image('AAAA')
    reads({})
    await backfillMeta('u', 'd')
    expect(fs.updateDoc).toHaveBeenCalledWith('ref', { labels: [], fields: {}, fieldsFor: ['other'] })
  })
  it('a read that rejects writes nothing', async () => {
    firstPage({})
    image('AAAA')
    fs.readPage.mockRejectedValue(new Error('offline'))
    await backfillMeta('u', 'd').catch(() => {})
    expect(fs.updateDoc).not.toHaveBeenCalled()
    expect(fs.txUpdate).not.toHaveBeenCalled()
  })
  it('no image writes nothing and does not read', async () => {
    firstPage({})
    image(undefined)
    await backfillMeta('u', 'd')
    expect(fs.readPage).not.toHaveBeenCalled()
    expect(fs.updateDoc).not.toHaveBeenCalled()
  })
  it('skips a page that already has labels', async () => {
    firstPage({ labels: [] })
    image('AAAA')
    await backfillMeta('u', 'd')
    expect(fs.readPage).not.toHaveBeenCalled()
  })
})

describe('fillTypedFields', () => {
  const page1 = { index: 0, status: 'done', lines: [], docType: 'homework', fields: { Subject: 'Math', Event: '' } }
  beforeEach(() => {
    fs.updateDoc.mockClear()
    fs.txUpdate.mockClear()
    fs.readFields.mockReset()
    fs.getDocs.mockResolvedValue({ docs: [{ id: 'p0', data: () => page1 }] })
    fs.getDoc.mockResolvedValue({ data: () => ({ jpeg: 'AAAA' }) })
    fs.current = { ...page1, title: 'T', subject: '', tags: [] }
  })
  it('adds only empty keys and marks the type', async () => {
    fs.readFields.mockResolvedValue({ Event: 'Zoo', Seat: '12', Subject: 'Hacked' })
    await fillTypedFields('u', 'd', 'ticket_or_pass')
    expect(fs.readFields).toHaveBeenCalledWith('AAAA', 'ticket_or_pass')
    expect(fs.txUpdate).toHaveBeenCalledWith('ref', { fields: { Subject: 'Math', Event: 'Zoo', Seat: '12' }, fieldsFor: ['homework', 'ticket_or_pass'] })
  })
  it('writes nothing when the marker already has the type', async () => {
    fs.readFields.mockResolvedValue({ Event: 'Zoo' })
    fs.current = { ...page1, title: 'T', subject: '', tags: [], fieldsFor: ['ticket_or_pass'] }
    await fillTypedFields('u', 'd', 'ticket_or_pass')
    expect(fs.txUpdate).not.toHaveBeenCalledWith('ref', expect.objectContaining({ fieldsFor: expect.anything() }))
  })
  it('marks the type on an empty reply', async () => {
    fs.readFields.mockResolvedValue({})
    await fillTypedFields('u', 'd', 'ticket_or_pass')
    expect(fs.txUpdate).toHaveBeenCalledWith('ref', { fields: { Subject: 'Math', Event: '' }, fieldsFor: ['homework', 'ticket_or_pass'] })
  })
  it('a failed read writes nothing', async () => {
    fs.readFields.mockRejectedValue(new Error('offline'))
    await expect(fillTypedFields('u', 'd', 'ticket_or_pass')).rejects.toThrow('offline')
    expect(fs.txUpdate).not.toHaveBeenCalled()
    expect(fs.updateDoc).not.toHaveBeenCalled()
  })
})
