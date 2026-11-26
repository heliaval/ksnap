import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/firebase', () => ({ ai: {}, getSetting: () => 'm' }))
import { deviceStatus } from './device'

afterEach(() => vi.unstubAllGlobals())

describe('deviceStatus', () => {
  it('is unavailable without the API', async () => expect(await deviceStatus()).toBe('unavailable'))
  it('passes the browser status through', async () => {
    vi.stubGlobal('LanguageModel', { availability: async () => 'downloadable' })
    expect(await deviceStatus()).toBe('downloadable')
  })
  it('treats errors as unavailable', async () => {
    vi.stubGlobal('LanguageModel', {
      availability: async () => {
        throw new Error('x')
      },
    })
    expect(await deviceStatus()).toBe('unavailable')
  })
})
