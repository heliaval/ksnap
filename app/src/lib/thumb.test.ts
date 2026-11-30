import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { straightenToDataUrl } from './quad'
import { makeThumb, MAX_THUMB } from './thumb'

vi.mock('./quad', async (orig) => ({ ...(await orig<typeof import('./quad')>()), straightenToDataUrl: vi.fn(async () => 'data:straight') }))

const FULL = [0, 0, 1000, 0, 1000, 1000, 0, 1000]
let draws: unknown[][]
let sizes: [number, number][]
let encodes: string[]
let loaded: string[]
let fail: boolean

beforeEach(() => {
  draws = []
  sizes = []
  encodes = []
  loaded = []
  fail = false
  vi.mocked(straightenToDataUrl).mockClear()
  class FakeImage {
    naturalWidth = 1000
    naturalHeight = 500
    onload: () => void = () => {}
    onerror: () => void = () => {}
    set src(v: string) {
      loaded.push(v)
      queueMicrotask(() => (fail ? this.onerror() : this.onload()))
    }
  }
  vi.stubGlobal('Image', FakeImage)
  vi.spyOn(document, 'createElement').mockImplementation(() => {
    const c = {
      width: 0,
      height: 0,
      getContext: () => ({ drawImage: (...a: unknown[]) => draws.push(a) }),
      toDataURL: (_t: string, q: number) => {
        sizes.push([c.width, c.height])
        return encodes.shift() ?? `ok${q}`
      },
    }
    return c as never
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('makeThumb', () => {
  it('uses the straightened page when the quad covers it', async () => {
    expect(await makeThumb('data:photo', [100, 100, 900, 900], FULL as never)).toBe('ok0.7')
    expect(loaded).toEqual(['data:straight'])
    expect(sizes[0]).toEqual([320, 160])
  })
  it('straightens a small item too, instead of cropping the box', async () => {
    const small = [300, 300, 620, 300, 620, 620, 300, 620] // about 10% of the photo
    expect(await makeThumb('data:photo', [300, 300, 620, 620], small as never)).toBe('ok0.7')
    expect(straightenToDataUrl).toHaveBeenCalledWith('data:photo', small)
    expect(loaded).toEqual(['data:straight'])
  })
  it('crops to the box when there is no usable quad', async () => {
    await makeThumb('data:photo', [100, 100, 900, 900], null)
    expect(straightenToDataUrl).not.toHaveBeenCalled()
    expect(loaded).toEqual(['data:photo'])
    expect(draws[0].slice(1, 5)).toEqual([85, 43, 830, 415])
  })
  it('uses the whole photo with neither', async () => {
    await makeThumb('data:photo', null, null)
    expect(draws[0].slice(1, 5)).toEqual([0, 0, 1000, 500])
  })
  it('falls back to the whole photo when straightening fails', async () => {
    vi.mocked(straightenToDataUrl).mockRejectedValueOnce(new Error('x'))
    expect(await makeThumb('data:photo', null, FULL as never)).toBe('ok0.7')
    expect(loaded).toEqual(['data:photo'])
  })
  it('retries at 0.5 when the first encode is too big', async () => {
    encodes = ['x'.repeat(40000)]
    expect(await makeThumb('data:photo', null, null)).toBe('ok0.5')
  })
  it('retries at 240px when 0.5 is still too big', async () => {
    encodes = ['x'.repeat(MAX_THUMB), 'x'.repeat(MAX_THUMB)]
    expect(await makeThumb('data:photo', null, null)).toBe('ok0.5')
    expect(sizes[2]).toEqual([240, 120])
  })
  it('returns null when every encode is too big', async () => {
    encodes = Array(3).fill('x'.repeat(MAX_THUMB))
    expect(await makeThumb('data:photo', null, null)).toBeNull()
  })
  it('returns null when the image fails to load', async () => {
    fail = true
    expect(await makeThumb('data:photo', null, null)).toBeNull()
  })
})
