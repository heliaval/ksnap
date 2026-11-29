// Paper grain: greyscale fractal noise as a 256px tile. A texture file dropped at src/assets/table-texture.{webp,jpg} replaces it.
const dropped = Object.values(import.meta.glob('/src/assets/table-texture.{webp,jpg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>)[0]
const NOISE = "<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='256' height='256' filter='url(#n)'/></svg>"

/** URL of the grain texture: the dropped file when it exists, else an inline noise tile. */
export const grainUrl = (): string => dropped ?? `data:image/svg+xml,${encodeURIComponent(NOISE)}`
