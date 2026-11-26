import { getGenerativeModel, InferenceMode } from 'firebase/ai'
import { ai, getSetting } from '@/firebase'

export type DeviceStatus = 'unavailable' | 'downloadable' | 'downloading' | 'available'

// Chrome's built-in LanguageModel API; not in the TS DOM lib yet.
type LM = { availability(o?: object): Promise<string>; create(): Promise<{ destroy(): void }> }
const lm = () => (globalThis as unknown as { LanguageModel?: LM }).LanguageModel

/** Text-only availability (no image expectation). */
export async function deviceStatus(): Promise<DeviceStatus> {
  try {
    const s = await lm()?.availability({ expectedInputs: [{ type: 'text' }] })
    return s === 'downloadable' || s === 'downloading' || s === 'available' ? s : 'unavailable'
  } catch {
    return 'unavailable'
  }
}

/** Downloads the on-device model. Must be called from a click. */
export function prepareDevice(onProgress: (p: number) => void): Promise<void> {
  return getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams: { model: getSetting('cloud_model') } }).initializeDeviceModel(onProgress)
}

/** Creates and destroys one session so the first real call is fast (the first one costs ~10 s). */
export async function warmUp(): Promise<void> {
  try {
    ;(await lm()?.create())?.destroy()
  } catch {
    // best effort
  }
}
