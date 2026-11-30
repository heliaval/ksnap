type Pixels = { data: Uint8ClampedArray; width: number; height: number }
type RGB = number[]

const N = 64 // scanlines per side
const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]
const chMed = (cols: RGB[]) => [0, 1, 2].map((c) => med(cols.map((p) => p[c])))
const dist = (p: RGB, q: RGB) => {
  const r = p[0] - q[0], g = p[1] - q[1], b = p[2] - q[2]
  return Math.hypot((r + g + b) / 3, 2 * (r - g), 2 * ((r + g) / 2 - b))
}

// ponytail: one straight line per side, a curved or folded page edge can't be followed; a per-column fit is the upgrade
/** Whitens the surface outside the page: per side, finds the paper/background boundary on 64 scanlines, fits a straight line through it and whitens everything outside that line (1 px antialiased). Sides without a confident line stay untouched, so ink and ruled lines are never changed. Returns whether any side was cleaned. */
export function cleanEdges(img: Pixels): boolean {
  const { data, width: w, height: h } = img
  const m = Math.min(w, h)
  if (m < 8) return false
  const D = Math.ceil(0.1 * m)
  const white = new Float32Array(w * h)
  const sides: [number, (t: number, d: number) => number][] = [
    [w, (t, d) => d * w + t],
    [w, (t, d) => (h - 1 - d) * w + t],
    [h, (t, d) => t * w + d],
    [h, (t, d) => t * w + w - 1 - d],
  ]
  const rgb = (i: number): RGB => [data[4 * i], data[4 * i + 1], data[4 * i + 2]]
  let cleaned = false
  for (const [L, at] of sides) {
    const ts = Array.from({ length: N }, (_, k) => Math.floor(L * (0.1 + (0.8 * (k + 0.5)) / N)))
    const paper = chMed(ts.flatMap((t) => Array.from({ length: D + 1 }, (_, k) => rgb(at(t, D + k)))))
    const outer = ts.flatMap((t) => [rgb(at(t, 0)), rgb(at(t, 1))]).filter((c) => dist(c, paper) > 18)
    if (outer.length < 0.15 * 2 * N) continue
    const contrast = dist(paper, chMed(outer))
    if (contrast < 20) continue
    const T = Math.max(18, contrast / 2)
    // per scanline: the split d minimising paper-like pixels before it + non-paper pixels after it
    const ds = ts.map((t) => {
      const non = Array.from({ length: D }, (_, d) => dist(rgb(at(t, d)), paper) > T)
      let cost = non.filter(Boolean).length, best = cost, at0 = 0
      for (let d = 0; d < D; d++) {
        cost += non[d] ? -1 : 1
        if (cost < best) { best = cost; at0 = d + 1 }
      }
      return at0
    })
    const half = N / 2
    const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
    const x1 = mean(ts.slice(0, half)), x2 = mean(ts.slice(half))
    const d1 = med(ds.slice(0, half)), d2 = med(ds.slice(half))
    const line = (t: number) => d1 + ((d2 - d1) * (t - x1)) / (x2 - x1)
    const tol = Math.max(2, 0.01 * m)
    const near = ts.filter((t, k) => Math.abs(ds[k] - line(t)) <= tol).length
    const ends = [line(0), line(L - 1)]
    if (near < 0.6 * N || Math.max(...ends) <= 0 || Math.max(...ends) >= D) continue
    for (let t = 0; t < L; t++) {
      const ln = line(t)
      for (let d = 0; d < ln + 1 && d <= D; d++) {
        const i = at(t, d)
        white[i] = Math.max(white[i], Math.min(1, ln + 1 - d))
      }
    }
    cleaned = true
  }
  for (let i = 0; i < w * h; i++)
    if (white[i] > 0) for (let c = 0; c < 3; c++) data[4 * i + c] += (255 - data[4 * i + c]) * white[i]
  return cleaned
}
