import type { Box, DocType } from './types'

export const DOC_TYPES: readonly DocType[] = ['sticky_note', 'receipt', 'homework', 'gift_card', 'ticket_or_pass', 'other']

export const TYPE_LABEL: Record<DocType, string> = {
  sticky_note: 'Sticky note',
  receipt: 'Receipt',
  homework: 'Homework',
  gift_card: 'Gift card',
  ticket_or_pass: 'Pass or ticket',
  other: 'Other',
}

const clamp = (n: number) => Math.round(Math.min(1000, Math.max(0, n)))

/** The page type and item box from the cloud read reply. Never throws; anything unusable is null. */
export function parseReadMeta(json: string): { docType: DocType | null; box: Box | null } {
  let o: unknown
  try {
    o = JSON.parse(json)
  } catch {
    return { docType: null, box: null }
  }
  const r = (o && typeof o === 'object' ? o : {}) as { docType?: unknown; box?: unknown }
  const docType = DOC_TYPES.find((t) => t === r.docType) ?? null
  let box: Box | null = null
  if (Array.isArray(r.box) && r.box.length === 4 && r.box.every((n) => typeof n === 'number' && Number.isFinite(n))) {
    const [a, b, c, d] = r.box.map(clamp)
    if (a < c && b < d) box = [a, b, c, d]
  }
  return { docType, box }
}
