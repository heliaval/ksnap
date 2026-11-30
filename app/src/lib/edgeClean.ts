type Pixels = { data: Uint8ClampedArray; width: number; height: number }

// ponytail: colour flood from the border, a surface the same colour as the paper can't be separated; a cloud segmentation mask is the upgrade
/** Whitens surface that reaches the border: pixels connected to the edge whose colour is far from the paper (median of the central half), confined to a band 4% of the shorter side wide so ruled lines can't carry the fill into the ink. Skips, unchanged, when that would whiten more than `maxShare` of the image. Returns whether it cleaned. */
export function cleanEdges(img: Pixels, threshold = 60, maxShare = 0.35): boolean {
  const { data, width: w, height: h } = img
  const hist = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)]
  let n = 0
  for (let y = h >> 2; y < h - (h >> 2); y++)
    for (let x = w >> 2; x < w - (w >> 2); x++, n++) for (let c = 0; c < 3; c++) hist[c][data[4 * (y * w + x) + c]]++
  if (!n) return false
  const paper = hist.map((hc) => { let i = 0; for (let s = hc[0]; s <= n / 2; s += hc[++i]); return i })
  const t2 = threshold * threshold
  const far = (p: number) => {
    const o = 4 * p, r = data[o] - paper[0], g = data[o + 1] - paper[1], b = data[o + 2] - paper[2]
    return r * r + g * g + b * b > t2
  }
  const seen = new Uint8Array(w * h)
  const stack = new Int32Array(w * h)
  let top = 0
  const b = Math.ceil(0.04 * Math.min(w, h))
  const inBand = (p: number) => { const x = p % w, y = (p - x) / w; return x < b || y < b || x >= w - b || y >= h - b }
  const push = (p: number) => { if (!seen[p] && inBand(p) && far(p)) { seen[p] = 1; stack[top++] = p } }
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1) }
  let filled = 0
  const limit = maxShare * w * h
  while (top) {
    const p = stack[--top], x = p % w
    if (++filled > limit) return false
    if (x > 0) push(p - 1)
    if (x < w - 1) push(p + 1)
    if (p >= w) push(p - w)
    if (p < w * (h - 1)) push(p + w)
  }
  for (let p = 0; p < w * h; p++) if (seen[p]) data[4 * p] = data[4 * p + 1] = data[4 * p + 2] = 255
  return true
}
