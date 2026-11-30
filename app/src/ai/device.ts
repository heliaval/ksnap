import { getGenerativeModel, InferenceMode } from 'firebase/ai'
import { ai, getSetting } from '@/firebase'

export type DeviceStatus = 'unavailable' | 'downloadable' | 'downloading' | 'available'

// Chrome's built-in LanguageModel API; not in the TS DOM lib yet.
type LM = { availability(o?: object): Promise<string>; create(o?: object): Promise<{ destroy(): void }> }
const lm = () => (globalThis as unknown as { LanguageModel?: LM }).LanguageModel

/** Text-only, English create options. Status, warm-up and every device call use the same ones so they agree. */
export const DEVICE_OPTIONS = {
  expectedInputs: [{ type: 'text' as const, languages: ['en'] }],
  expectedOutputs: [{ type: 'text' as const, languages: ['en'] }],
}

/** Text-only availability (no image expectation). */
export async function deviceStatus(): Promise<DeviceStatus> {
  try {
    const s = await lm()?.availability(DEVICE_OPTIONS)
    return s === 'downloadable' || s === 'downloading' || s === 'available' ? s : 'unavailable'
  } catch {
    return 'unavailable'
  }
}

/** Downloads the on-device model. Must be called from a click. */
export function prepareDevice(onProgress: (p: number) => void): Promise<void> {
  return getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    onDeviceParams: { createOptions: DEVICE_OPTIONS },
    inCloudParams: { model: getSetting('cloud_model') },
  }).initializeDeviceModel(onProgress)
}

/** Creates and destroys one session so the first real call is fast (the first one costs ~10 s). */
export async function warmUp(): Promise<void> {
  try {
    ;(await lm()?.create(DEVICE_OPTIONS))?.destroy()
  } catch {
    // best effort
  }
}
