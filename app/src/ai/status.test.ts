import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'

vi.mock('./device', () => ({ deviceStatus: vi.fn(async () => 'available'), warmUp: vi.fn(async () => {}) }))
vi.mock('@/firebase', () => ({ ai: {}, getSetting: vi.fn() }))
import { deviceStatus, warmUp } from './device'
import { deviceTrouble, setDeviceTrouble } from './run'
import { MODEL_NAME, statusTexts, statusSentence, useModelStatus, useOnline } from './status'

afterEach(() => { cleanup(); vi.clearAllMocks(); vi.useRealTimers(); setDeviceTrouble(null) })

describe('statusTexts', () => {
  it('device online: connected with the model, then online', () => {
    expect(MODEL_NAME).toBe('Gemini Nano 4')
    expect(statusTexts({ model: MODEL_NAME, where: 'device', online: true })).toEqual(['Connected to PC, Gemini Nano 4', 'Online'])
  })
  it('device offline starts with Offline', () => {
    expect(statusTexts({ model: MODEL_NAME, where: 'device', online: false })).toEqual(['Offline', 'Gemini Nano 4 on this device'])
  })
  it('cloud: cloud model, reason, connection', () => {
    expect(statusTexts({ model: MODEL_NAME, where: 'cloud', detail: 'Model not downloaded', online: true })).toEqual(['Using the cloud model', 'Model not downloaded', 'Online'])
    expect(statusTexts({ model: MODEL_NAME, where: 'cloud', online: false })).toEqual(['Using the cloud model', 'Offline'])
  })
})

describe('statusSentence', () => {
  it('describes the whole status', () => {
    expect(statusSentence({ model: MODEL_NAME, where: 'device', online: true })).toBe('Connected to PC, Gemini Nano 4, online')
    expect(statusSentence({ model: MODEL_NAME, where: 'device', online: false })).toBe('Gemini Nano 4, running on this device, offline')
    expect(statusSentence({ model: MODEL_NAME, where: 'cloud', detail: 'Model not downloaded', online: false })).toBe('Using the cloud model, Model not downloaded, offline')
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
  it('ready device gives a device status', async () => {
    const { result } = renderHook(() => useModelStatus())
    expect(result.current.status).toBeNull()
    await waitFor(() => expect(result.current.device).toBe('available'))
    await waitFor(() => expect(result.current.status).toMatchObject({ where: 'device', online: true }))
  })
  it('not downloaded is cloud with a reason', async () => {
    vi.mocked(deviceStatus).mockResolvedValueOnce('downloadable')
    const { result } = renderHook(() => useModelStatus())
    await waitFor(() => expect(result.current.status).toMatchObject({ where: 'cloud', detail: 'Model not downloaded' }))
  })
  it('re-checks every 10 s while downloading', async () => {
    vi.useFakeTimers()
    vi.mocked(deviceStatus).mockResolvedValueOnce('downloading').mockResolvedValue('available')
    const { result } = renderHook(() => useModelStatus())
    await act(async () => {})
    expect(result.current.status).toMatchObject({ where: 'cloud', detail: 'Model downloading' })
    await act(async () => { await vi.advanceTimersByTimeAsync(10000) })
    expect(result.current.status?.where).toBe('device')
    await act(async () => { await vi.advanceTimersByTimeAsync(30000) })
    expect(deviceStatus).toHaveBeenCalledTimes(2)
  })
  it('re-checks on window focus', async () => {
    vi.mocked(deviceStatus).mockResolvedValueOnce('downloadable').mockResolvedValue('available')
    const { result } = renderHook(() => useModelStatus())
    await waitFor(() => expect(result.current.status?.where).toBe('cloud'))
    act(() => { window.dispatchEvent(new Event('focus')) })
    await waitFor(() => expect(result.current.status?.where).toBe('device'))
  })
  it('shows trouble as cloud with the reason', async () => {
    const { result } = renderHook(() => useModelStatus())
    await waitFor(() => expect(result.current.status?.where).toBe('device'))
    act(() => { setDeviceTrouble('On-device model timed out') })
    expect(result.current.status).toEqual({ model: MODEL_NAME, where: 'cloud', detail: 'On-device model timed out', trouble: true, online: true })
  })
  it('retry clears trouble and warms up', async () => {
    setDeviceTrouble('On-device model failed')
    const { result } = renderHook(() => useModelStatus())
    await waitFor(() => expect(result.current.status?.trouble).toBe(true))
    act(() => { result.current.retry() })
    expect(deviceTrouble.reason).toBeNull()
    expect(warmUp).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(result.current.status).toMatchObject({ where: 'device' }))
    expect(deviceStatus).toHaveBeenCalledTimes(2)
  })
  it('sees trouble set between render and subscribe', async () => {
    let first = true
    const { result } = renderHook(() => {
      const r = useModelStatus()
      if (first) { first = false; setDeviceTrouble('On-device model failed') }
      return r
    })
    await waitFor(() => expect(result.current.status?.trouble).toBe(true))
  })
  it('a re-check that finds the device available clears trouble', async () => {
    setDeviceTrouble('On-device model failed')
    const { result } = renderHook(() => useModelStatus())
    await waitFor(() => expect(result.current.status?.trouble).toBe(true))
    act(() => { window.dispatchEvent(new Event('focus')) })
    await waitFor(() => expect(result.current.status).toMatchObject({ where: 'device' }))
    expect(deviceTrouble.reason).toBeNull()
  })
  it('unsubscribes on unmount', async () => {
    const { unmount } = renderHook(() => useModelStatus())
    await act(async () => {})
    unmount()
    expect(deviceTrouble.listeners.size).toBe(0)
  })
})
