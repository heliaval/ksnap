import { useEffect, useState } from 'react'
import { deviceStatus, type DeviceStatus } from './device'

/** The on-device model's display name, one place to change it. */
export const MODEL_NAME = 'Gemini 4 Nano'

export type ModelStatus = { model: string; where: 'device' | 'cloud'; detail?: string; hardware?: string; online: boolean }

const reason: Record<Exclude<DeviceStatus, 'available'>, string> = {
  downloadable: 'Model not downloaded',
  downloading: 'Model downloading',
  unavailable: 'Not supported here',
}

/** The texts the status line rotates through; the first is the resting one. */
export const statusTexts = (s: ModelStatus): string[] => {
  const net = s.online ? 'Online' : 'Offline'
  if (s.where === 'cloud') return ['Using the cloud model', ...(s.detail ? [s.detail] : []), net]
  const mid = [`${s.model} on this device`, ...(s.hardware ? [s.hardware] : [])]
  return s.online ? ['Connected to External PC', ...mid, net] : [net, ...mid]
}

/** One static sentence for screen readers. */
export const statusSentence = (s: ModelStatus): string =>
  [...(s.where === 'cloud' ? ['Using the cloud model', ...(s.detail ? [s.detail] : [])] : [s.model, 'running on this device', ...(s.hardware ? [s.hardware] : [])]), s.online ? 'online' : 'offline'].join(', ')

const cap = (s: string) => (s.length > 28 ? `${s.slice(0, 27)}…` : s)

let hardware: Promise<string | undefined> | undefined
export const _resetHardware = () => { hardware = undefined }

/** A short device string computed in the browser; never sent or stored. Resolved once. */
export function hardwareLabel(): Promise<string | undefined> {
  hardware ??= (async () => {
    try {
      const adapter = (navigator as { gpu?: { requestAdapter(): Promise<{ info?: { description?: string; vendor?: string; architecture?: string } } | null> } }).gpu?.requestAdapter()
      const info = (await Promise.race([adapter, new Promise<undefined>((r) => setTimeout(r, 2000))]))?.info
      const gpu = info?.description?.trim() || `${info?.vendor ?? ''} ${info?.architecture ?? ''}`.trim()
      if (gpu) return cap(gpu)
    } catch {
      // fall through to CPU cores
    }
    const n = navigator.hardwareConcurrency
    return n ? `${n} CPU cores` : undefined
  })()
  return hardware
}

export function useOnline(): boolean {
  const [on, setOn] = useState(() => navigator.onLine)
  useEffect(() => {
    const up = () => setOn(true)
    const down = () => setOn(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down) }
  }, [])
  return on
}

/** `device` is the raw availability (null while unknown); `status` is null until it is known. */
export function useModelStatus(): { device: DeviceStatus | null; status: ModelStatus | null } {
  const [device, setDevice] = useState<DeviceStatus | null>(null)
  const [hw, setHw] = useState<string>()
  const online = useOnline()
  useEffect(() => {
    let live = true
    deviceStatus().then((s) => { if (live) setDevice(s) }).catch(() => {})
    void hardwareLabel().then((h) => { if (live) setHw(h) })
    return () => { live = false }
  }, [])
  if (!device) return { device, status: null }
  return {
    device,
    status: device === 'available'
      ? { model: MODEL_NAME, where: 'device', hardware: hw, online }
      : { model: MODEL_NAME, where: 'cloud', detail: reason[device], online },
  }
}
