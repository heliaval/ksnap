import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateContent, getGenerativeModel, reply } from './mock'

vi.mock('firebase/ai', async (orig) => ({ ...(await orig<typeof import('firebase/ai')>()), getGenerativeModel }))
vi.mock('@/firebase', () => ({ ai: {}, getSetting: () => 'test-model' }))
vi.mock('./device', async (orig) => ({ ...(await orig<typeof import('./device')>()), deviceStatus: vi.fn(async () => 'available') }))
import { InferenceMode } from 'firebase/ai'
import { deviceStatus, DEVICE_OPTIONS } from './device'
import { deviceTrouble, run, setDeviceTrouble } from './run'

const PREFER = InferenceMode.PREFER_ON_DEVICE
const modes = () => getGenerativeModel.mock.calls.map((c) => (c[1] as { mode: string }).mode)
const count = (m: string) => modes().filter((x) => x === m).length
const reqOpts = (i: number) => (getGenerativeModel.mock.calls[i] as unknown[])[2]
const fail = (name: string) => generateContent.mockRejectedValueOnce(new DOMException('x', name))

beforeEach(() => {
  generateContent.mockReset()
  getGenerativeModel.mockClear()
  vi.mocked(deviceStatus).mockClear()
  deviceTrouble.listeners.clear()
  setDeviceTrouble(null)
  vi.mocked(deviceStatus).mockResolvedValue('available')
})

describe('run', () => {
  it('goes to the cloud without trying the device when unavailable', async () => {
    vi.mocked(deviceStatus).mockResolvedValue('unavailable')
    reply('hi', 'in_cloud')
    expect(await run(PREFER, 'p')).toEqual({ text: 'hi', source: 'cloud' })
    expect(getGenerativeModel).toHaveBeenCalledTimes(1)
    expect(getGenerativeModel.mock.calls[0][1]).toMatchObject({ mode: 'only_in_cloud', inCloudParams: { model: 'test-model' } })
    expect(reqOpts(0)).toEqual({ timeout: 30000 })
    expect(deviceTrouble.reason).toBeNull()
  })

  it('goes to the cloud for ONLY_IN_CLOUD without checking the device', async () => {
    reply('hi', 'in_cloud')
    await run(InferenceMode.ONLY_IN_CLOUD, 'p')
    expect(modes()).toEqual(['only_in_cloud'])
    expect(deviceStatus).not.toHaveBeenCalled()
  })

  it('uses the device with text-only options and a signal', async () => {
    reply('hi')
    expect(await run(PREFER, 'p')).toEqual({ text: 'hi', source: 'device' })
    const params = getGenerativeModel.mock.calls[0][1] as { mode: string; onDeviceParams: { createOptions: unknown; promptOptions: { signal: unknown } } }
    expect(params.mode).toBe('only_on_device')
    expect(params.onDeviceParams.createOptions).toEqual(DEVICE_OPTIONS)
    expect(params.onDeviceParams.promptOptions.signal).toBeInstanceOf(AbortSignal)
  })

  it('retries once on a transient error, then succeeds', async () => {
    fail('UnknownError')
    reply('hi')
    expect(await run(PREFER, 'p')).toEqual({ text: 'hi', source: 'device' })
    expect(count('only_on_device')).toBe(2)
    expect(count('only_in_cloud')).toBe(0)
    expect(deviceTrouble.reason).toBeNull()
  })

  it('falls back to the cloud after two transient failures', async () => {
    fail('UnknownError')
    fail('UnknownError')
    reply('hi', 'in_cloud')
    expect(await run(PREFER, 'p')).toEqual({ text: 'hi', source: 'cloud' })
    expect(modes()).toEqual(['only_on_device', 'only_on_device', 'only_in_cloud'])
    expect(deviceTrouble.reason).toBe('On-device model failed')
  })

  it('falls back at once on timeout', async () => {
    fail('TimeoutError')
    reply('hi', 'in_cloud')
    await run(PREFER, 'p')
    expect(modes()).toEqual(['only_on_device', 'only_in_cloud'])
    expect(reqOpts(1)).toEqual({ timeout: 30000 })
    expect(deviceTrouble.reason).toBe('On-device model timed out')
  })

  it('treats an abort as a timeout', async () => {
    fail('AbortError')
    reply('hi', 'in_cloud')
    await run(PREFER, 'p')
    expect(count('only_on_device')).toBe(1)
    expect(deviceTrouble.reason).toBe('On-device model timed out')
  })

  it('falls back at once on quota', async () => {
    fail('QuotaExceededError')
    reply('hi', 'in_cloud')
    await run(PREFER, 'p')
    expect(modes()).toEqual(['only_on_device', 'only_in_cloud'])
    expect(deviceTrouble.reason).toBe('Text too long for the on-device model')
  })

  it('a cloud error propagates', async () => {
    vi.mocked(deviceStatus).mockResolvedValue('unavailable')
    generateContent.mockRejectedValueOnce(new Error('cloud down'))
    await expect(run(PREFER, 'p')).rejects.toThrow('cloud down')
  })

  it('skips the device while trouble is set', async () => {
    setDeviceTrouble('On-device model failed')
    reply('hi', 'in_cloud')
    expect(await run(PREFER, 'p')).toEqual({ text: 'hi', source: 'cloud' })
    expect(modes()).toEqual(['only_in_cloud'])
    expect(deviceStatus).not.toHaveBeenCalled()
  })

  it('falls back at once on the safety filter', async () => {
    fail('NotReadableError')
    reply('hi', 'in_cloud')
    await run(PREFER, 'p')
    expect(modes()).toEqual(['only_on_device', 'only_in_cloud'])
  })

  it('falls back to the cloud when the device call hangs', async () => {
    vi.useFakeTimers()
    try {
      generateContent.mockReturnValueOnce(new Promise(() => {}))
      reply('hi', 'in_cloud')
      const p = run(PREFER, 'p', { deviceMs: 1000 })
      await vi.advanceTimersByTimeAsync(1000)
      expect(await p).toEqual({ text: 'hi', source: 'cloud' })
      expect(deviceTrouble.reason).toBe('On-device model timed out')
    } finally {
      vi.useRealTimers()
    }
  })

  it('passes custom timeouts', async () => {
    vi.mocked(deviceStatus).mockResolvedValue('unavailable')
    reply('hi', 'in_cloud')
    await run(PREFER, 'p', { deviceMs: 10000, cloudMs: 10000 })
    expect(reqOpts(0)).toEqual({ timeout: 10000 })
  })
})
