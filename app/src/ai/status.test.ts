import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'

vi.mock('./device', () => ({ deviceStatus: vi.fn(async () => 'available') }))
import { deviceStatus } from './device'
import { MODEL_NAME, hardwareLabel, statusTexts, statusSentence, useModelStatus, useOnline, _resetHardware } from './status'

const setGpu = (gpu: unknown) => Object.defineProperty(navigator, 'gpu', { value: gpu, configurable: true })
const setCores = (n: unknown) => Object.defineProperty(navigator, 'hardwareConcurrency', { value: n, configurable: true })
const adapter = (info: object) => ({ requestAdapter: async () => ({ info }) })

afterEach(() => { cleanup(); _resetHardware(); setGpu(undefined); setCores(8); vi.clearAllMocks() })

describe('statusTexts', () => {
  it('device online: connected first, model, hardware, online', () => {
    expect(statusTexts({ model: MODEL_NAME, where: 'device', hardware: 'NVIDIA Ada', online: true })).toEqual(['Connected to External PC', 'Gemini 4 Nano on this device', 'NVIDIA Ada', 'Online'])
  })
  it('device without hardware skips it', () => {
    expect(statusTexts({ model: MODEL_NAME, where: 'device', online: true })).toEqual(['Connected to External PC', 'Gemini 4 Nano on this device', 'Online'])
  })
  it('device offline starts with Offline', () => {
    expect(statusTexts({ model: MODEL_NAME, where: 'device', hardware: 'x', online: false })).toEqual(['Offline', 'Gemini 4 Nano on this device', 'x'])
  })
  it('cloud: cloud model, reason, connection', () => {
    expect(statusTexts({ model: MODEL_NAME, where: 'cloud', detail: 'Model not downloaded', hardware: 'x', online: true })).toEqual(['Using the cloud model', 'Model not downloaded', 'Online'])
    expect(statusTexts({ model: MODEL_NAME, where: 'cloud', online: false })).toEqual(['Using the cloud model', 'Offline'])
  })
})

describe('statusSentence', () => {
  it('describes the whole status', () => {
    expect(statusSentence({ model: MODEL_NAME, where: 'device', hardware: 'intel gen-9', online: true })).toBe('Gemini 4 Nano, running on this device, intel gen-9, online')
    expect(statusSentence({ model: MODEL_NAME, where: 'cloud', detail: 'Model not downloaded', online: false })).toBe('Using the cloud model, Model not downloaded, offline')
  })
})

describe('hardwareLabel', () => {
  it('prefers description', async () => {
    setGpu(adapter({ description: 'RTX 4070', vendor: 'nvidia', architecture: 'ada' }))
    expect(await hardwareLabel()).toBe('RTX 4070')
  })
  it('falls back to vendor + architecture', async () => {
    setGpu(adapter({ description: '', vendor: 'nvidia', architecture: 'ada' }))
    expect(await hardwareLabel()).toBe('nvidia ada')
  })
  it('falls back to CPU cores', async () => {
    setGpu(adapter({}))
    setCores(12)
    expect(await hardwareLabel()).toBe('12 CPU cores')
  })
  it('no gpu throws: still CPU cores', async () => {
    setGpu({ requestAdapter: async () => { throw new Error('no') } })
    setCores(4)
    expect(await hardwareLabel()).toBe('4 CPU cores')
  })
  it('nothing available returns undefined', async () => {
    setCores(undefined)
    expect(await hardwareLabel()).toBeUndefined()
  })
  it('gives up on a stuck adapter after 2s and uses CPU cores', async () => {
    vi.useFakeTimers()
    setGpu({ requestAdapter: () => new Promise(() => {}) })
    setCores(6)
    const p = hardwareLabel()
    await vi.advanceTimersByTimeAsync(2000)
    expect(await p).toBe('6 CPU cores')
    vi.useRealTimers()
  })
  it('truncates long strings', async () => {
    setGpu(adapter({ description: 'A'.repeat(40) }))
    const s = (await hardwareLabel())!
    expect(s.length).toBe(28)
    expect(s.endsWith('…')).toBe(true)
  })
})

describe('useOnline', () => {
  it('follows online/offline events and cleans up', () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const { result, unmount } = renderHook(() => useOnline())
    expect(result.current).toBe(true)
    act(() => { window.dispatchEvent(new Event('offline')) })
    expect(result.current).toBe(false)
    act(() => { window.dispatchEvent(new Event('online')) })
    expect(result.current).toBe(true)
    unmount()
    for (const n of ['online', 'offline']) {
      expect(remove.mock.calls.some((c) => c[0] === n)).toBe(true)
      expect(add.mock.calls.filter((c) => c[0] === n).length).toBe(remove.mock.calls.filter((c) => c[0] === n).length)
    }
  })
})

describe('useModelStatus', () => {
  it('ready device gives a device status with hardware', async () => {
    setGpu(adapter({ description: 'RTX 4070' }))
    const { result } = renderHook(() => useModelStatus())
    expect(result.current.status).toBeNull()
    await waitFor(() => expect(result.current.device).toBe('available'))
    await waitFor(() => expect(result.current.status).toMatchObject({ where: 'device', hardware: 'RTX 4070', online: true }))
  })
  it('not downloaded is cloud with a reason', async () => {
    vi.mocked(deviceStatus).mockResolvedValueOnce('downloadable')
    const { result } = renderHook(() => useModelStatus())
    await waitFor(() => expect(result.current.status).toMatchObject({ where: 'cloud', detail: 'Model not downloaded' }))
    expect(result.current.status?.hardware).toBeUndefined()
  })
})
