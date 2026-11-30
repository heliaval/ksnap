import { getGenerativeModel, InferenceMode } from 'firebase/ai'
import { ai, getSetting } from '@/firebase'
import { DEVICE_OPTIONS, deviceStatus } from './device'

export type Source = 'device' | 'cloud'

/** Why the last on-device call fell back to the cloud; the status line subscribes through listeners. */
export const deviceTrouble: { reason: string | null; listeners: Set<() => void> } = { reason: null, listeners: new Set() }

export function setDeviceTrouble(reason: string | null): void {
  deviceTrouble.reason = reason
  deviceTrouble.listeners.forEach((l) => l())
}

const NON_TRANSIENT = ['TimeoutError', 'AbortError', 'QuotaExceededError', 'NotSupportedError', 'NotAllowedError']
const nameOf = (e: unknown) => (e as { name?: string } | null)?.name ?? ''
const reasonFor = (name: string) =>
  name === 'TimeoutError' || name === 'AbortError'
    ? 'On-device model timed out'
    : name === 'QuotaExceededError'
      ? 'Text too long for the on-device model'
      : 'On-device model failed'

/**
 * One text-only call. PREFER_ON_DEVICE with an available device makes up to two timed
 * device attempts (a retry only for transient errors), then falls back to a timed cloud call.
 * Source comes from response.inferenceSource.
 */
// ponytail: the SDK owns device sessions and keeps one alive between calls; move to direct LanguageModel sessions (destroy, measureInputUsage) if memory pressure shows up.
export async function run(
  mode: (typeof InferenceMode)[keyof typeof InferenceMode],
  prompt: string,
  { deviceMs = 20000, cloudMs = 30000 }: { deviceMs?: number; cloudMs?: number } = {},
): Promise<{ text: string; source: Source }> {
  if (mode === InferenceMode.PREFER_ON_DEVICE && (await deviceStatus()) === 'available') {
    let name = ''
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        // promptOptions only types responseConstraint, but the SDK passes it straight to session.prompt.
        const promptOptions = { signal: AbortSignal.timeout(deviceMs) } as object
        const model = getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE, onDeviceParams: { createOptions: DEVICE_OPTIONS, promptOptions } })
        const r = answer((await model.generateContent(prompt)).response)
        if (deviceTrouble.reason) setDeviceTrouble(null)
        return r
      } catch (e) {
        name = nameOf(e)
        if (NON_TRANSIENT.includes(name)) break
      }
    }
    setDeviceTrouble(reasonFor(name))
  }
  const model = getGenerativeModel(ai, { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams: { model: getSetting('cloud_model') } }, { timeout: cloudMs })
  return answer((await model.generateContent(prompt)).response)
}

const answer = (response: { text(): string; inferenceSource?: string }) => ({
  text: response.text(),
  source: (response.inferenceSource === 'on_device' ? 'device' : 'cloud') as Source,
})
