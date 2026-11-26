import katex from 'katex'

export type MathPart = { math: false; value: string } | { math: true; value: string; display: boolean }

const MATH = /(?<!\\)\$\$([\s\S]+?)(?<!\\)\$\$|(?<!\\)\$([^$\n]+?)(?<!\\)\$/g

/** Splits text into plain and `$...$` / `$$...$$` parts. */
export function splitMath(text: string): MathPart[] {
  const parts: MathPart[] = []
  let at = 0
  for (const m of text.matchAll(MATH)) {
    if (m.index > at) parts.push({ math: false, value: text.slice(at, m.index) })
    parts.push({ math: true, value: m[1] ?? m[2], display: m[1] !== undefined })
    at = m.index + m[0].length
  }
  if (at < text.length) parts.push({ math: false, value: text.slice(at) })
  return parts
}

export function renderCheck(text: string): { ok: true } | { ok: false; segment: string; error: string } {
  const parts = splitMath(text)
  const stray = parts.find((p) => !p.math && /(?<!\\)\$/.test(p.value))
  if (stray) return { ok: false, segment: stray.value, error: 'Unbalanced $' }
  for (const p of parts) {
    if (!p.math) continue
    try {
      katex.renderToString(p.value, { throwOnError: true })
    } catch (e) {
      return { ok: false, segment: p.value, error: String(e instanceof Error ? e.message : e).replace(/^KaTeX parse error: /, '') }
    }
  }
  return { ok: true }
}

/** Contents of every `$...$` and `$$...$$` part. */
export const mathSegments = (text: string): string[] => splitMath(text).flatMap((p) => (p.math ? [p.value] : []))
