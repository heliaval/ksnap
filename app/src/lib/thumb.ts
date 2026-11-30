import { cropRect } from './crop'
import { parseQuad, straightenToDataUrl } from './quad'
import type { Box, Quad } from './types'

export const MAX_THUMB = 38000 // firestore.rules: doc.thumb must be shorter than 40000
/** Bump to remake every stored thumbnail as it scrolls into view. 3: only the paper, on white. 4: straight-edge white background. */
export const THUMB_V = 4

const load = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = () => rej(new Error('image failed'))
    img.src = src
  })

/** A small JPEG data URL of the page for the Library card: straightened whenever there is a usable outline, else cropped to the box, else the whole photo. Null when it cannot be made small enough. Never throws. */
export async function makeThumb(photo: string, box: Box | null | undefined, quad: Quad | null | undefined): Promise<string | null> {
  try {
    const q = parseQuad(quad)
    const straight = q ? await straightenToDataUrl(photo, q).catch(() => null) : null
    const img = await load(straight ?? photo)
    const r = (!straight && cropRect(box, img.naturalWidth, img.naturalHeight)) || { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight }
    for (const [side, quality] of [[320, 0.7], [320, 0.5], [240, 0.5]]) {
      const s = side / Math.max(r.w, r.h)
      const c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(r.w * s))
      c.height = Math.max(1, Math.round(r.h * s))
      const ctx = c.getContext('2d')
      if (!ctx) return null
      ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height)
      const url = c.toDataURL('image/jpeg', quality)
      if (url.length < MAX_THUMB) return url
    }
    return null
  } catch {
    return null
  }
}
