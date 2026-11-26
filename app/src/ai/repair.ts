import { InferenceMode } from 'firebase/ai'
import { getSetting } from '@/firebase'
import { renderCheck } from '@/lib/latex'
import { run, type Source } from './run'

const clean = (s: string) => s.trim().replace(/^```\w*\n?|\n?```$/g, '').trim().replace(/^\$+|\$+$/g, '').trim()

/** Repairs the first failing `$...$` segment: device first, then one cloud call. */
// ponytail: fixes one segment per call (renderCheck reports the first); a line with two broken segments goes to null.
export async function repairLatex(text: string, error: string): Promise<{ text: string; source: Source } | null> {
  const check = renderCheck(text)
  if (check.ok) return { text, source: 'device' }
  const prompt = `${getSetting('repair_prompt')}\n\nLaTeX: ${check.segment}\nError: ${check.error || error}`
  for (const mode of [InferenceMode.PREFER_ON_DEVICE, InferenceMode.ONLY_IN_CLOUD]) {
    try {
      const r = await run(mode, prompt)
      const fixed = text.replace(check.segment, () => clean(r.text))
      if (renderCheck(fixed).ok) return { text: fixed, source: r.source }
    } catch {
      // device failure falls through to the cloud call
    }
  }
  return null
}
