export function fitSize(w: number, h: number, max = 1024): { w: number; h: number } {
  const s = Math.min(1, max / Math.max(w, h))
  return { w: Math.round(w * s), h: Math.round(h * s) }
}

export function acceptsFile(f: { type: string; size: number }): { ok: true } | { ok: false; reason: string } {
  if (f.type !== 'image/jpeg' && f.type !== 'image/png')
    return { ok: false, reason: `That file is a ${(f.type.split('/')[1] || 'unknown').toUpperCase()} image. Choose a JPEG or PNG photo.` }
  if (f.size > 25 * 1024 * 1024) return { ok: false, reason: 'That photo is over 25 MB. Choose a smaller JPEG or PNG.' }
  return { ok: true }
}

/** Resizes to fit `max` and returns base64 JPEG without the data-URL prefix. */
export async function downscaleToJpeg(file: Blob, max = 1024, quality = 0.85): Promise<string> {
  const bmp = await createImageBitmap(file)
  const { w, h } = fitSize(bmp.width, bmp.height, max)
  const canvas = new OffscreenCanvas(w, h)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  const buf = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/jpeg', quality })).arrayBuffer())
  let bin = ''
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(bin)
}
