import { beforeEach, describe, expect, it, vi } from 'vitest'
const m = vi.hoisted(() => ({
  updateDoc: vi.fn(async (..._a: unknown[]) => {}),
  getDocs: vi.fn(),
  getImage: vi.fn(),
  makeThumb: vi.fn(),
}))
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(() => 'pages'), doc: vi.fn(() => 'ref'), query: vi.fn(() => 'q'), orderBy: vi.fn(), limit: vi.fn(),
  getDocs: m.getDocs, updateDoc: m.updateDoc,
}))
vi.mock('@/firebase', () => ({ db: {} }))
vi.mock('./docs', () => ({ getImage: m.getImage }))
vi.mock('@/lib/thumb', () => ({ makeThumb: m.makeThumb }))
import type { Doc } from '@/lib/types'
import { backfillThumb } from './thumb'

const d = { id: 'd1' } as Doc
beforeEach(() => {
  vi.clearAllMocks()
  m.getDocs.mockResolvedValue({ docs: [{ id: 'p1', data: () => ({ box: [1, 2, 3, 4], quad: null }) }] })
  m.getImage.mockResolvedValue('JPEG')
  m.makeThumb.mockResolvedValue('data:thumb')
})

describe('backfillThumb', () => {
  it('makes the thumbnail from page 1 and writes it back', async () => {
    expect(await backfillThumb('u', d)).toBe('data:thumb')
    expect(m.getImage).toHaveBeenCalledWith('u', 'd1', 'p1')
    expect(m.makeThumb).toHaveBeenCalledWith('data:image/jpeg;base64,JPEG', [1, 2, 3, 4], null)
    expect(m.updateDoc).toHaveBeenCalledWith('ref', { thumb: 'data:thumb' })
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
  it('returns null when there is no page or no thumbnail', async () => {
    m.makeThumb.mockResolvedValue(null)
    expect(await backfillThumb('u', d)).toBeNull()
    m.getDocs.mockResolvedValue({ docs: [] })
    expect(await backfillThumb('u', d)).toBeNull()
    expect(m.updateDoc).not.toHaveBeenCalled()
  })
})
