import type { Quad } from './types'
import { cleanEdges } from './edgeClean'

const clamp = (n: number) => Math.round(Math.min(1000, Math.max(0, n)))
const MIN_AREA = 40_000 // 4% of the 1000 x 1000 scale, same as crop.ts
const PAGE_AREA = 250_000 // 25%

const area = (q: Quad) => {
  let s = 0
  for (let i = 0; i < 4; i++) s += q[2 * i] * q[(2 * i + 3) % 8] - q[(2 * i + 2) % 8] * q[2 * i + 1]
  return Math.abs(s) / 2
}

/** The four paper corners from the cloud read: [x1,y1,...,x4,y4] as TL, TR, BR, BL, 0..1000. Null when unusable. Never throws. */
export function parseQuad(raw: unknown): Quad | null {
  if (!Array.isArray(raw) || raw.length !== 8 || !raw.every((n) => typeof n === 'number' && Number.isFinite(n))) return null
  const q = raw.map(clamp) as Quad
  const [x1, y1, x2, y2, x3, y3, x4, y4] = q
  if (!(x1 < x2 && x4 < x3 && y1 < y4 && y2 < y3)) return null
  const sign = [0, 1, 2, 3].map((i) => {
    const [ax, ay, bx, by, cx, cy] = [0, 1, 2, 3, 4, 5].map((k) => q[(2 * i + k) % 8])
    return Math.sign((bx - ax) * (cy - by) - (by - ay) * (cx - bx))
  })
  if (sign[0] === 0 || sign.some((s) => s !== sign[0]) || area(q) < MIN_AREA) return null
  const d = (a: number, b: number) => Math.hypot(q[2 * a] - q[2 * b], q[2 * a + 1] - q[2 * b + 1])
  const ratio = (d(0, 1) + d(3, 2)) / (d(0, 3) + d(1, 2))
  return ratio >= 0.2 && ratio <= 5 ? q : null
}

/** True when the outline is the page itself (at least 25% of the photo), not a small item on a table. */
export const coversPage = (q: Quad): boolean => area(q) >= PAGE_AREA

type Pt = [number, number]

// ponytail: geometric inset, rounded or torn corners can keep a speck of surface; a cloud segmentation mask is the upgrade
/** Moves each corner `f` of the way toward the centroid, so the model's loose edge falls outside the warp. */
export function insetQuad(q: Quad, f = 0.015): Quad {
  const cx = (q[0] + q[2] + q[4] + q[6]) / 4
  const cy = (q[1] + q[3] + q[5] + q[7]) / 4
  return q.map((n, i) => clamp(n + ((i % 2 ? cy : cx) - n) * f)) as Quad
}

/** The 3x3 matrix (row-major, h[8] = 1) taking each src point to its dst point. Null when the system is singular. */
export function homography(src: Pt[], dst: Pt[]): number[] | null {
  const m = src.flatMap(([x, y], i) => {
    const [u, v] = dst[i]
    return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]
  })
  for (let c = 0; c < 8; c++) {
    let p = c
    for (let r = c + 1; r < 8; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r
    if (Math.abs(m[p][c]) < 1e-12) return null
    ;[m[c], m[p]] = [m[p], m[c]]
    for (let r = 0; r < 8; r++) {
      if (r === c) continue
      const f = m[r][c] / m[c][c]
      for (let k = c; k < 9; k++) m[r][k] -= f * m[c][k]
    }
  }
  return [...m.map((row, i) => row[8] / row[i]), 1]
}

export function applyH(h: number[], x: number, y: number): Pt {
  const w = h[6] * x + h[7] * y + h[8]
  return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]
}

const px = (q: Quad, w: number, h: number): Pt[] => [0, 1, 2, 3].map((i) => [(q[2 * i] / 1000) * w, (q[2 * i + 1] / 1000) * h])

/** Output size of the straightened page: edge lengths in photo pixels, long side at most maxSide. Null when a side is under 64 px. */
export function warpSize(q: Quad, imgW: number, imgH: number, maxSide = 1024): { w: number; h: number } | null {
  const [a, b, c, d] = px(q, imgW, imgH)
  const len = (p: Pt, r: Pt) => Math.hypot(p[0] - r[0], p[1] - r[1])
  let w = (len(a, b) + len(d, c)) / 2
  let h = (len(a, d) + len(b, c)) / 2
  const s = Math.min(1, maxSide / Math.max(w, h))
  w = Math.round(w * s)
  h = Math.round(h * s)
  return w < 64 || h < 64 ? null : { w, h }
}

/** Warps the page outline, inset 1.5%, onto a flat rectangle (inverse mapping, bilinear sampling) and returns a JPEG data URL; anything outside the photo, and surface still touching the edge, is white. Needs a real canvas; not covered in jsdom. */
export function straightenToDataUrl(src: string, outline: Quad, maxSide = 1024): Promise<string> {
  const q = insetQuad(outline)
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      try {
        const [iw, ih] = [img.naturalWidth, img.naturalHeight]
        const size = warpSize(q, iw, ih, maxSide)
        if (!size) return reject(new Error('outline too small'))
        const { w, h } = size
        const from = document.createElement('canvas')
        from.width = iw
        from.height = ih
        const fctx = from.getContext('2d', { willReadFrequently: true })
        const to = document.createElement('canvas')
        to.width = w
        to.height = h
        const tctx = to.getContext('2d')
        if (!fctx || !tctx) return reject(new Error('no canvas'))
        fctx.drawImage(img, 0, 0)
        const H = homography([[0, 0], [w, 0], [w, h], [0, h]], px(q, iw, ih))
        if (!H) return reject(new Error('degenerate outline'))
        const s = fctx.getImageData(0, 0, iw, ih).data
        const out = tctx.createImageData(w, h)
        let outside = 0
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const [sx, sy] = applyH(H, x + 0.5, y + 0.5)
            const o = 4 * (y * w + x)
            out.data[o + 3] = 255
            if (!(sx >= 0 && sy >= 0 && sx <= iw && sy <= ih)) { outside++; out.data[o] = out.data[o + 1] = out.data[o + 2] = 255; continue }
            const fx = Math.min(iw - 1, Math.max(0, sx - 0.5))
            const fy = Math.min(ih - 1, Math.max(0, sy - 0.5))
            const x0 = Math.floor(fx), y0 = Math.floor(fy)
            const x1 = Math.min(iw - 1, x0 + 1), y1 = Math.min(ih - 1, y0 + 1)
            const tx = fx - x0, ty = fy - y0
            for (let c = 0; c < 3; c++) {
              const top = s[4 * (y0 * iw + x0) + c] * (1 - tx) + s[4 * (y0 * iw + x1) + c] * tx
              const bot = s[4 * (y1 * iw + x0) + c] * (1 - tx) + s[4 * (y1 * iw + x1) + c] * tx
              out.data[o + c] = top * (1 - ty) + bot * ty
            }
          }
        }
        if (outside > (w * h) / 2) return reject(new Error('mostly outside the photo'))
        cleanEdges(out)
        tctx.putImageData(out, 0, 0)
        resolve(to.toDataURL('image/jpeg', 0.85))
      } catch (e) {
        reject(e)
      }
    }
    img.onerror = () => reject(new Error('image failed'))
    img.src = src
  })
}
