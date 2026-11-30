import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/firebase', () => ({ ai: {}, getSetting: () => 'm' }))
import { DEVICE_OPTIONS, deviceStatus, warmUp } from './device'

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

describe('DEVICE_OPTIONS', () => {
  it('deviceStatus asks availability with DEVICE_OPTIONS', async () => {
    const availability = vi.fn(async () => 'available')
    vi.stubGlobal('LanguageModel', { availability })
    await deviceStatus()
    expect(availability).toHaveBeenCalledWith(DEVICE_OPTIONS)
  })
  it('warmUp creates with DEVICE_OPTIONS', async () => {
    const destroy = vi.fn()
    const create = vi.fn(async () => ({ destroy }))
    vi.stubGlobal('LanguageModel', { create })
    await warmUp()
    expect(create).toHaveBeenCalledWith(DEVICE_OPTIONS)
    expect(destroy).toHaveBeenCalled()
  })
})
