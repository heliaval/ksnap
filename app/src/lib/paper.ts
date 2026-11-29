export const PAPER_COLORS = ['white', 'cream', 'yellow', 'pink', 'blue', 'green', 'orange', 'grey', 'kraft', 'other'] as const
export type PaperColor = (typeof PAPER_COLORS)[number]
export const RULINGS = ['lined', 'dotted', 'grid', 'blank'] as const
export type Ruling = (typeof RULINGS)[number]

/** Card fills for real paper (DESIGN.md paper tints). White and other use the token fill. */
export const PAPER_TINT: Partial<Record<PaperColor, string>> = {
  cream: '#f7f3e3',
  yellow: '#f6efc4',
  pink: '#f4e4e2',
  blue: '#e3eaee',
  green: '#e9ffe1',
  orange: '#f5e6d6',
  grey: '#ebebe6',
  kraft: '#e3d6bf',
}

const lum = (hex: string) =>
  [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0)

/** WCAG 2 contrast ratio of two #rrggbb colours. */
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
