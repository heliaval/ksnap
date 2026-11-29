export interface BgEnv { width: number; coarse: boolean; cores: number; dpr: number }

/** Background tuning by screen: phones (narrow or touch) get bigger, slower, cheaper settings. */
export function bgProfile({ width, coarse, cores, dpr }: BgEnv) {
  const phone = width < 768 || coarse
  const cap = phone && cores <= 4 ? 1 : 1.5 // cores <= 4 is a cheap low-end hint
  return {
    phone,
    dpr: Math.min(dpr || 1, cap),
    slats: phone ? { slatWidth: 14, slatHeight: 40, gap: 5 } : { slatWidth: 12, slatHeight: 34, gap: 4 },
    speed: phone ? 0.25 : undefined, // undefined keeps the preset's speed
    // opacity 0.17 keeps muted text >= 4.5:1 over a strand peak
    strands: phone ? { lineCount: 4, lineWidth: 4, opacity: 0.17 } : { lineCount: 5, lineWidth: 2, opacity: 0.17 },
  }
}

export const readBgProfile = () =>
  bgProfile({
    width: window.innerWidth,
    coarse: !!window.matchMedia?.('(pointer: coarse)')?.matches,
    cores: navigator.hardwareConcurrency || 8,
    dpr: window.devicePixelRatio,
  })
