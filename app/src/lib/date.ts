/** "Nov 26" this year, "Nov 26, 2025" otherwise. */
export const shortDate = (d: Date, now = new Date()) =>
  d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() !== now.getFullYear() && { year: 'numeric' }) })

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

/** A local day, or null when it does not exist (Dec 45 does not roll over into January). */
const day = (y: number, m: number, d: number) => { const t = new Date(y, m, d); return t.getMonth() === m && t.getDate() === d ? t : null }

/** A ticket's own date, short ("Dec 3"), the first day of a range. Text that is not a date stays as written; no date at all falls back to the document's.
 *  Reads the text with regexes, never Date string parsing, which differs between browsers (WebKit rejects "Dec 6"). */
export function stubDate(raw: string | undefined, fallback: Date, now = new Date()) {
  const t = raw?.trim()
  if (!t) return shortDate(fallback, now)
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t)
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(t) // M/D/YYYY
  const named = /^([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s+(\d{4})\b)?/i.exec(t) // "Dec 3", "December 3, 2026", "Dec 3-5"
  const month = named ? MONTHS.findIndex((n) => n.startsWith(named[1].toLowerCase())) : -1
  const d = iso ? day(+iso[1], +iso[2] - 1, +iso[3])
    : us ? day(+us[3], +us[1] - 1, +us[2])
    : named && month >= 0 ? day(named[3] ? +named[3] : now.getFullYear(), month, +named[2])
    : null
  return d ? shortDate(d, now) : t
}
