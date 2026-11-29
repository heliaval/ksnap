import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'

vi.mock('./device', () => ({ deviceStatus: vi.fn(async () => 'available') }))
import { deviceStatus } from './device'
import { MODEL_NAME, statusTexts, statusSentence, useModelStatus, useOnline } from './status'

afterEach(() => { cleanup(); vi.clearAllMocks() })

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
})
