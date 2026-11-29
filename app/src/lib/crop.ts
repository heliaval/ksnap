import type { Box, DocType } from './types'

export type Rect = { x: number; y: number; w: number; h: number }

const PAD = 15 // 1.5% of the 0..1000 scale, per side
const MIN_AREA = 40_000 // 4% of the 1000 x 1000 scale
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** The pixel rectangle of an item box [ymin, xmin, ymax, xmax] (0..1000), padded and clamped. Null when it cannot be trusted. */
export function cropRect(box: Box | null | undefined, imgW: number, imgH: number): Rect | null {
  if (!Array.isArray(box) || box.length !== 4 || !box.every((n) => typeof n === 'number' && Number.isFinite(n))) return null
  if (!(imgW > 0 && imgH > 0)) return null
  const [a, b, c, d] = box.map((n) => clamp(n, 0, 1000))
  if (a >= c || b >= d || (c - a) * (d - b) < MIN_AREA) return null
  const [y0, x0, y1, x1] = [a - PAD, b - PAD, c + PAD, d + PAD].map((n) => clamp(n, 0, 1000))
  const x = Math.round((x0 / 1000) * imgW)
  const y = Math.round((y0 / 1000) * imgH)
  return { x, y, w: Math.round((x1 / 1000) * imgW) - x, h: Math.round((y1 / 1000) * imgH) - y }
}

/** Width over height of the frame the crop is shown in. */
export function frameAspect(type: DocType, r: Rect): number {
  const a = r.w / r.h
  if (type === 'gift_card') return a >= 1 ? 1.586 : 1 / 1.586
  if (type === 'ticket_or_pass') return a >= 1 ? clamp(a, 2, 3.2) : clamp(a, 1 / 3.2, 1 / 2)
  if (type === 'receipt') return clamp(a, 0.2, 0.6)
  return a
}

/** Draws the rect of the photo stretched to the frame shape and returns a JPEG data URL. Needs a real canvas; not covered in jsdom. */
export function cropToDataUrl(src: string, r: Rect, aspect: number, maxW = 1000): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const w = Math.round(Math.min(r.w, maxW))
      const h = Math.round(w / aspect)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) return reject(new Error('no canvas'))
      ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, w, h)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => reject(new Error('image failed'))
    img.src = src
  })
}
