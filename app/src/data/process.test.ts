import { describe, expect, it, vi } from 'vitest'
import { ReadParseError } from '@/lib/lines'
import type { Doc, Line, Page } from '@/lib/types'
import { acceptPlan, nextIndex, fileIfReady, pickGroup, processPage, titlePatch } from './process'

const line = (text: string, render: Line['render'] = 'ok'): Line => ({ label: 'Q1', kind: 'printed', text, render, fix: null, edited: false })
const read = (lines: Line[]) => vi.fn(async () => ({ lines, ms: 12, model: 'm' })) as never

describe('processPage', () => {
  it('repairs failed lines and saves done', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    const repair = vi.fn(async () => ({ text: '$x$', source: 'device' as const }))
    await processPage({ read: read([line('$x', 'failed'), line('ok')]), repair, savePage }, 'jpeg')
    expect(repair).toHaveBeenCalledTimes(1)
    expect(savePage).toHaveBeenCalledWith({
      status: 'done',
      lines: [{ ...line('$x$'), fix: 'device' }, line('ok')],
      model: 'm',
      readMs: 12,
    })
  })

  it('keeps the line failed when repair returns null', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    await processPage({ read: read([line('$x', 'failed')]), repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[0][0].lines?.[0].render).toBe('failed')
  })

  it.each([new ReadParseError('bad json'), new TypeError('x is not iterable')])('saves an error when read throws %s', async (err) => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    await processPage({ read: vi.fn(async () => { throw err }) as never, repair: async () => null, savePage }, 'jpeg')
    expect(savePage).toHaveBeenCalledWith({ status: 'error', error: err.message })
  })

  it('errors on more lines than the rules allow', async () => {
    const savePage = vi.fn(async (_p: Partial<Page>) => {})
    await processPage({ read: read(Array.from({ length: 401 }, () => line('a'))), repair: async () => null, savePage }, 'jpeg')
    expect(savePage.mock.calls[0][0].status).toBe('error')
  })
})

const doc = (over: Partial<Doc> = {}): Doc => ({ id: 'd', title: '', subject: '', titleUserSet: false, titleSource: null, pageCount: 1, tags: [], updatedAt: new Date(), ...over })
const page = (status: Page['status']): Page => ({ id: 'p', index: 0, status, error: null, lines: [line('hi')], model: null, readMs: null, groupSuggestion: null })

describe('titlePatch', () => {
  const next = { title: 'T', subject: 'S', tags: ['a'] }
  it('ignores automatic sources once the user set the title', () => {
    expect(titlePatch(doc({ titleUserSet: true }), next, 'cloud')).toBeNull()
  })
  it('user source sets titleUserSet', () => {
    expect(titlePatch(doc({ titleUserSet: true }), next, 'user')).toEqual({ ...next, titleSource: 'user', titleUserSet: true })
  })
  it('automatic source patches without titleUserSet', () => {
    expect(titlePatch(doc(), next, 'device')).toEqual({ ...next, titleSource: 'device' })
  })
})

describe('fileIfReady', () => {
  const fileDoc = vi.fn(async () => ({ title: 'T', subject: 'S', tags: ['a'], source: 'cloud' as const }))
  it('files once every page is done', async () => {
    const save = vi.fn(async () => {})
    await fileIfReady({ doc: doc(), pages: [page('done'), page('done')], fileDoc, save })
    expect(fileDoc).toHaveBeenCalledWith([line('hi'), line('hi')])
    expect(save).toHaveBeenCalledWith({ title: 'T', subject: 'S', tags: ['a'], titleSource: 'cloud' })
  })
  it('keeps the existing title when filing throws', async () => {
    const save = vi.fn(async () => {})
    const failing = vi.fn(async () => { throw new Error('Filing reply had no title') })
    await expect(fileIfReady({ doc: doc(), pages: [page('done')], fileDoc: failing, save })).resolves.toBeUndefined()
    expect(save).not.toHaveBeenCalled()
  })
  it('waits while a page is still reading, and skips user-titled docs', async () => {
    const save = vi.fn(async () => {})
    fileDoc.mockClear()
    await fileIfReady({ doc: doc(), pages: [page('done'), page('reading')], fileDoc, save })
    await fileIfReady({ doc: doc({ titleUserSet: true }), pages: [page('done')], fileDoc, save })
    expect(fileDoc).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })
})

describe('pickGroup', () => {
  const c = [{ docId: 'a', title: 'A', tail: 'ta' }, { docId: 'b', title: 'B', tail: 'tb' }, { docId: 'c', title: 'C', tail: 'tc' }]
  it('returns the first yes and stops asking', async () => {
    const ask = vi.fn(async (title: string) => ({ yes: title === 'B' || title === 'C', source: 'device' as const }))
    expect(await pickGroup(c, 'head', ask)).toEqual({ docId: 'b', title: 'B', source: 'device' })
    expect(ask).toHaveBeenCalledTimes(2)
    expect(ask).toHaveBeenCalledWith('B', 'tb', 'head')
  })
  it('returns null when none continue', async () => {
    expect(await pickGroup(c, 'h', async () => ({ yes: false, source: 'cloud' }))).toBeNull()
  })
})

describe('nextIndex', () => {
  it('is 0 with no pages and highest + 1 otherwise', () => {
    expect(nextIndex(null)).toBe(0)
    expect(nextIndex(0)).toBe(1)
    expect(nextIndex(4)).toBe(5)
  })
})

describe('acceptPlan', () => {
  const seen = { maxIndex: 4 as number | null, count: 3 }
  it('moves after the highest index and deletes a single-page source', () => {
    expect(acceptPlan({ pageCount: 1 }, { pageCount: 3 }, seen)).toEqual({ action: 'move', index: 5, deleteSource: true, srcCount: 0 })
  })
  it('keeps a source that gained pages and decrements its count', () => {
    expect(acceptPlan({ pageCount: 2 }, { pageCount: 3 }, seen)).toMatchObject({ action: 'move', deleteSource: false, srcCount: 1 })
  })
  it('clears the suggestion when the target is gone', () => {
    expect(acceptPlan({ pageCount: 1 }, null, seen)).toEqual({ action: 'clear' })
  })
  it('is stale when the target page count changed since the index query', () => {
    expect(acceptPlan({ pageCount: 1 }, { pageCount: 4 }, seen)).toEqual({ action: 'stale' })
  })
})
