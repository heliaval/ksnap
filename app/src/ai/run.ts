import { getGenerativeModel, InferenceMode } from 'firebase/ai'
import { ai, getSetting } from '@/firebase'

export type Source = 'device' | 'cloud'

/** One text-only call. Source comes from response.inferenceSource. */
export async function run(mode: (typeof InferenceMode)[keyof typeof InferenceMode], prompt: string): Promise<{ text: string; source: Source }> {
  const model = getGenerativeModel(ai, { mode, inCloudParams: { model: getSetting('cloud_model') } })
  const { response } = await model.generateContent(prompt)
  return { text: response.text(), source: response.inferenceSource === 'on_device' ? 'device' : 'cloud' }
}
