import { beforeEach, describe, expect, it, vi } from 'vitest'
const m = vi.hoisted(() => ({
  updateDoc: vi.fn(async (..._a: unknown[]) => {}),
  getDocs: vi.fn(),
  getImage: vi.fn(),
  makeThumb: vi.fn(),
  read: vi.fn(),
  refreshDoc: vi.fn(async (..._a: unknown[]) => {}),
}))
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(() => 'pages'), doc: vi.fn(() => 'ref'), query: vi.fn(() => 'q'), orderBy: vi.fn(), limit: vi.fn(),
  getDocs: m.getDocs, updateDoc: m.updateDoc,
}))
vi.mock('@/firebase', () => ({ db: {} }))
vi.mock('./docs', () => ({ getImage: m.getImage, refreshDoc: m.refreshDoc }))
vi.mock('@/ai/read', () => ({ readPage: m.read }))
vi.mock('@/lib/thumb', () => ({ makeThumb: m.makeThumb, THUMB_V: 3 }))
import type { Doc } from '@/lib/types'
import { backfillThumb } from './thumb'

const d = { id: 'd1' } as Doc
const cloud = { lines: [{ text: 'ignored' }], ms: 1, model: 'm', docType: 'ticket_or_pass', box: [5, 6, 7, 8], quad: [1, 2, 3, 4, 5, 6, 7, 8], paperColor: 'kraft', ruling: null, labels: ['volunteer'], fields: { Event: 'Gala' } }
const Q = [100, 100, 900, 100, 900, 900, 100, 900]
beforeEach(() => {
  vi.clearAllMocks()
  m.getDocs.mockResolvedValue({ docs: [{ id: 'p1', ref: 'pref', data: () => ({ box: [1, 2, 3, 4], quad: Q }) }] })
  m.read.mockResolvedValue(cloud)
  m.getImage.mockResolvedValue('JPEG')
  m.makeThumb.mockResolvedValue('data:thumb')
})

describe('backfillThumb', () => {
  it('makes the thumbnail from page 1 and writes it back', async () => {
    expect(await backfillThumb('u', d)).toBe('data:thumb')
    expect(m.getImage).toHaveBeenCalledWith('u', 'd1', 'p1')
    expect(m.makeThumb).toHaveBeenCalledWith('data:image/jpeg;base64,JPEG', [1, 2, 3, 4], Q)
    expect(m.read).not.toHaveBeenCalled()
    expect(m.updateDoc).toHaveBeenCalledWith('ref', { thumb: 'data:thumb', thumbV: 3 })
  })
  it('still returns the thumbnail when the write fails', async () => {
    m.updateDoc.mockRejectedValueOnce(new Error('denied'))
    expect(await backfillThumb('u', d)).toBe('data:thumb')
  })
  it('returns null when the page has no image, and writes nothing', async () => {
    m.getImage.mockResolvedValue(undefined)
    expect(await backfillThumb('u', d)).toBeNull()
    expect(m.updateDoc).not.toHaveBeenCalled()
  })
  it('returns null when there is no page or no thumbnail, marking only the attempt', async () => {
    m.makeThumb.mockResolvedValue(null)
    expect(await backfillThumb('u', d)).toBeNull()
    expect(m.updateDoc).toHaveBeenCalledWith('ref', { thumbV: 3 })
    m.updateDoc.mockClear()
    m.getDocs.mockResolvedValue({ docs: [] })
    expect(await backfillThumb('u', d)).toBeNull()
    expect(m.updateDoc).not.toHaveBeenCalled()
  })
  it('writes nothing when the read fails and no thumbnail could be made', async () => {
    m.getDocs.mockResolvedValue({ docs: [{ id: 'p1', ref: 'pref', data: () => ({ lines: [] }) }] })
    m.read.mockRejectedValue(new Error('offline'))
    m.makeThumb.mockResolvedValue(null)
    expect(await backfillThumb('u', d)).toBeNull()
    expect(m.updateDoc).not.toHaveBeenCalled()
  })

  describe('older documents without outline', () => {
    const bare = () => m.getDocs.mockResolvedValue({ docs: [{ id: 'p1', ref: 'pref', data: () => ({ lines: [] }) }] })
    it('reads once, fills the page, rebuilds the thumbnail and tags the document', async () => {
      bare()
      expect(await backfillThumb('u', d)).toBe('data:thumb')
      expect(m.read).toHaveBeenCalledTimes(1)
      expect(m.read).toHaveBeenCalledWith('JPEG')
      expect(m.updateDoc).toHaveBeenCalledWith('pref', { docType: 'ticket_or_pass', box: [5, 6, 7, 8], quad: [1, 2, 3, 4, 5, 6, 7, 8], paperColor: 'kraft', labels: ['volunteer'], fields: { Event: 'Gala' } })
      expect(m.refreshDoc).toHaveBeenCalledWith('u', 'd1')
      expect(m.makeThumb).toHaveBeenCalledWith('data:image/jpeg;base64,JPEG', [5, 6, 7, 8], [1, 2, 3, 4, 5, 6, 7, 8])
      expect(m.updateDoc).toHaveBeenCalledWith('ref', { thumb: 'data:thumb', thumbV: 3, paper: { color: 'kraft' } })
    })
    it('never writes docType to the document (refreshDoc owns it)', async () => {
      bare()
      await backfillThumb('u', d)
      await backfillThumb('u', { id: 'd1', docType: 'receipt' } as Doc)
      for (const c of m.updateDoc.mock.calls.filter((c) => c[0] === 'ref')) expect(c[1]).not.toHaveProperty('docType')
    })
    it('writes thumbV when no thumbnail could be made, so the next session does not read again', async () => {
      bare()
      m.read.mockResolvedValue({ ...cloud, quad: null, box: null, paperColor: null })
      m.makeThumb.mockResolvedValue(null)
      expect(await backfillThumb('u', d)).toBeNull()
      expect(m.updateDoc).toHaveBeenLastCalledWith('ref', { thumbV: 3 })
    })
    it('writes thumbV even when the cloud finds no outline', async () => {
      bare()
      m.read.mockResolvedValue({ ...cloud, docType: null, box: null, quad: null, paperColor: null })
      await backfillThumb('u', d)
      expect(m.updateDoc).toHaveBeenLastCalledWith('ref', { thumb: 'data:thumb', thumbV: 3 })
    })
    it('makes the plain-photo thumbnail without thumbV when the read fails', async () => {
      bare()
      m.read.mockRejectedValue(new Error('app check'))
      expect(await backfillThumb('u', d)).toBe('data:thumb')
      expect(m.makeThumb).toHaveBeenCalledWith('data:image/jpeg;base64,JPEG', undefined, undefined)
      expect(m.updateDoc).toHaveBeenCalledWith('ref', { thumb: 'data:thumb' })
      expect(m.updateDoc).not.toHaveBeenCalledWith('pref', expect.anything())
      expect(m.refreshDoc).not.toHaveBeenCalled()
    })
    it('reads a page that has a box but no quad (box crops are remade straightened)', async () => {
      m.getDocs.mockResolvedValue({ docs: [{ id: 'p1', ref: 'pref', data: () => ({ box: [1, 2, 3, 4], labels: ['mine'] }) }] })
      await backfillThumb('u', d)
      expect(m.read).toHaveBeenCalledTimes(1)
      expect(m.updateDoc).toHaveBeenCalledWith('pref', { docType: 'ticket_or_pass', quad: [1, 2, 3, 4, 5, 6, 7, 8], paperColor: 'kraft', fields: { Event: 'Gala' } })
      expect(m.makeThumb).toHaveBeenCalledWith('data:image/jpeg;base64,JPEG', [1, 2, 3, 4], [1, 2, 3, 4, 5, 6, 7, 8])
      expect(m.updateDoc).toHaveBeenLastCalledWith('ref', expect.objectContaining({ thumbV: 3 }))
    })
    it('skips the cloud when the page already has a quad', async () => {
      m.getDocs.mockResolvedValue({ docs: [{ id: 'p1', ref: 'pref', data: () => ({ quad: [1, 2, 3, 4, 5, 6, 7, 8] }) }] })
      await backfillThumb('u', d)
      expect(m.read).not.toHaveBeenCalled()
    })
    it('does nothing for gift cards, known or detected', async () => {
      bare()
      expect(await backfillThumb('u', { id: 'd1', docTypeUser: 'gift_card' } as Doc)).toBeNull()
      expect(m.read).not.toHaveBeenCalled()
      m.read.mockResolvedValue({ ...cloud, docType: 'gift_card' })
      expect(await backfillThumb('u', d)).toBeNull()
      expect(m.makeThumb).not.toHaveBeenCalled()
      expect(m.updateDoc).toHaveBeenLastCalledWith('ref', { thumbV: 3, paper: { color: 'kraft' } })
    })
  })
})
