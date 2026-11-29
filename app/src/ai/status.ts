import { useEffect, useState } from 'react'
import { deviceStatus, type DeviceStatus } from './device'

/** The on-device model's display name, one place to change it. */
export const MODEL_NAME = 'Gemini Nano 4'

export type ModelStatus = { model: string; where: 'device' | 'cloud'; detail?: string; online: boolean }

const reason: Record<Exclude<DeviceStatus, 'available'>, string> = {
  downloadable: 'Model not downloaded',
  downloading: 'Model downloading',
  unavailable: 'Not supported here',
}

/** The texts the status line rotates through; the first is the resting one. */
export const statusTexts = (s: ModelStatus): string[] => {
  const net = s.online ? 'Online' : 'Offline'
  if (s.where === 'cloud') return ['Using the cloud model', ...(s.detail ? [s.detail] : []), net]
  return s.online ? [`Connected to PC, ${s.model}`, net] : [net, `${s.model} on this device`]
}

/** One static sentence for screen readers. */
export const statusSentence = (s: ModelStatus): string =>
  s.where === 'device' && s.online ? `Connected to PC, ${s.model}, online` :
  [...(s.where === 'cloud' ? ['Using the cloud model', ...(s.detail ? [s.detail] : [])] : [s.model, 'running on this device']), s.online ? 'online' : 'offline'].join(', ')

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
  const online = useOnline()
  useEffect(() => {
    let live = true
    deviceStatus().then((s) => { if (live) setDevice(s) }).catch(() => {})
    return () => { live = false }
  }, [])
  if (!device) return { device, status: null }
  return {
    device,
    status: device === 'available'
      ? { model: MODEL_NAME, where: 'device', online }
      : { model: MODEL_NAME, where: 'cloud', detail: reason[device], online },
  }
}
