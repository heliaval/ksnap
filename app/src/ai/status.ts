import { useCallback, useEffect, useState } from 'react'
import { deviceStatus, warmUp, type DeviceStatus } from './device'
import { deviceTrouble, setDeviceTrouble } from './run'

/** The on-device model's display name, one place to change it. */
export const MODEL_NAME = 'Gemini Nano 4'

export type ModelStatus = { model: string; where: 'device' | 'cloud'; detail?: string; trouble?: boolean; online: boolean }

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

/**
 * `device` is the raw availability (null while unknown); `status` is null until it is known.
 * Re-checks on focus and every 10 s while the model downloads; `retry` clears device trouble and warms up.
 */
export function useModelStatus(): { device: DeviceStatus | null; status: ModelStatus | null; retry: () => void } {
  const [device, setDevice] = useState<DeviceStatus | null>(null)
  const [trouble, setTrouble] = useState(deviceTrouble.reason)
  const [tick, setTick] = useState(0)
  const online = useOnline()
  useEffect(() => {
    let live = true
    deviceStatus().then((s) => {
      if (!live) return
      setDevice(s)
      // A re-check (not the first check) that finds the device ready closes the run() circuit breaker.
      if (tick && s === 'available') setDeviceTrouble(null)
    }).catch(() => {})
    return () => { live = false }
  }, [tick])
  useEffect(() => {
    const again = () => setTick((t) => t + 1)
    const sync = () => setTrouble(deviceTrouble.reason)
    window.addEventListener('focus', again)
    deviceTrouble.listeners.add(sync)
    sync()
    return () => { window.removeEventListener('focus', again); deviceTrouble.listeners.delete(sync) }
  }, [])
  const waiting = device === 'downloadable' || device === 'downloading'
  useEffect(() => {
    if (!waiting) return
    const t = setInterval(() => setTick((x) => x + 1), 10000)
    return () => clearInterval(t)
  }, [waiting])
  const retry = useCallback(() => {
    setDeviceTrouble(null)
    setTick((t) => t + 1)
    warmUp().catch(() => {})
  }, [])
  if (!device) return { device, status: null, retry }
  return {
    device,
    retry,
    status: device !== 'available'
      ? { model: MODEL_NAME, where: 'cloud', detail: reason[device], online }
      : trouble
        ? { model: MODEL_NAME, where: 'cloud', detail: trouble, trouble: true, online }
        : { model: MODEL_NAME, where: 'device', online },
  }
}
