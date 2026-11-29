import type { Quad } from './types'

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
