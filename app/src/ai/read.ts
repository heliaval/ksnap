import { getGenerativeModel, InferenceMode } from 'firebase/ai'
import { ai, getSetting } from '@/firebase'
import { parseReadResponse } from '@/lib/lines'
import { parseReadMeta } from '@/lib/doctype'
import type { PaperColor, Ruling } from '@/lib/paper'
import type { Box, DocType, Line, Quad } from '@/lib/types'
import { READ_SCHEMA } from './prompts'

/** Cloud-only read of one page photo. */
export async function readPage(jpegBase64: string): Promise<{ lines: Line[]; ms: number; model: string; docType: DocType | null; box: Box | null; quad: Quad | null; paperColor: PaperColor | null; ruling: Ruling | null; labels: string[]; fields: Record<string, string> }> {
  const model = getSetting('cloud_model')
  const m = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: { model, generationConfig: { responseMimeType: 'application/json', responseSchema: READ_SCHEMA } },
  })
  const t0 = performance.now()
  const { response } = await m.generateContent([getSetting('read_prompt'), { type: 'inlineData', inlineData: { mimeType: 'image/jpeg', data: jpegBase64 } }])
  const text = response.text()
  return { lines: parseReadResponse(text), ...parseReadMeta(text), ms: Math.round(performance.now() - t0), model }
}
